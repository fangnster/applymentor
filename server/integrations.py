"""Optional, user-initiated connections for the local app."""

import base64
import hashlib
import re
import secrets
import threading
import time
from datetime import datetime, timezone
from email.message import EmailMessage
from email.utils import parseaddr
from typing import Literal
from urllib.parse import urlencode, urlsplit

from fastapi import APIRouter, HTTPException
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel, ConfigDict, Field

from .backup import instant
from .google_local import (
    begin,
    enabled,
    file_mode,
    finish,
    folder,
    google,
    lock,
    pending,
    read,
    remove_token,
    write,
)

router = APIRouter(prefix="/connections")
approvals = {}
sessions = set()
Service = Literal["gmail", "calendar"]


def clear_data():
    with lock:
        approvals.clear()
        pending.clear()
        for stop in sessions:
            stop.set()
        for service in ("gmail", "calendar"):
            remove_token(service)
        for name in ("last", "attempts", "enabled"):
            (folder() / name).unlink(missing_ok=True)


def capabilities():
    flags = read("enabled")
    return {key: flags.get(key) is True for key in ("gmail", "calendar", "browser")}


class Toggle(BaseModel):
    enabled: bool = Field(strict=True)


@router.post("/enable/{service}")
def toggle(service: Literal["gmail", "calendar", "browser"], data: Toggle):
    with lock:
        write("enabled", {**capabilities(), service: data.enabled})
        approvals.clear()
        pending.clear()
        if service == "browser" and not data.enabled:
            for stop in sessions:
                stop.set()
        return capabilities()


@router.get("")
def status():
    with lock:
        markers = {s: read(s) for s in ("gmail", "calendar")}
        warning = any(
            m.get("pending") or (not m.get("vault") and not file_mode())
            for m in markers.values()
            if m
        )
        return {
            "enabled": capabilities(),
            **{s: bool(m) for s, m in markers.items()},
            "last": read("last"),
            "storage": "file" if file_mode() else "OS",
            "repair": warning,
        }


@router.post("/connect/{service}")
def connect(service: Service):
    enabled(service)
    return begin(service)


@router.get("/callback", response_class=PlainTextResponse)
def callback(state: str = "", code: str = ""):
    with lock:
        service = finish(state, code)
        approvals.clear()
    return PlainTextResponse(
        service + " connected. Close this tab and refresh Connections.",
        headers={"Cache-Control": "no-store", "Referrer-Policy": "no-referrer"},
    )


@router.post("/disconnect/{service}")
def disconnect(service: Service):
    with lock:
        pending.clear()
        approvals.clear()
        remove_token(service)
    return status()


def require(condition, message="Check the supplied fields."):
    if not condition:
        raise HTTPException(422, message)


def classify(text):
    for name, pattern in [
        (
            "rejection",
            r"not moving forward|not proceed|regret|unfortunately|未通过|很遗憾",
        ),
        ("offer", r"job offer|offer letter|录用通知"),
        ("interview", r"interview|schedule a call|面试"),
        ("assessment", r"assessment|take.home|笔试"),
        ("received", r"application received|thank you for applying|收到.*申请"),
    ]:
        if re.search(pattern, text, re.I):
            return name
    return "other"


class Search(BaseModel):
    query: str = Field(max_length=500)


def identifier(value):
    require(re.fullmatch(r"[a-zA-Z0-9_-]{1,1024}", value))
    return value


def metadata(mid):
    names = ["Subject", "From", "Date", "Message-ID", "References", "Reply-To"]
    query = urlencode(
        [("format", "metadata")] + [("metadataHeaders", n) for n in names]
    )
    item = google("gmail", "GET", "messages/" + identifier(mid) + "?" + query, None)
    headers = {
        h["name"].lower(): " ".join(h["value"].splitlines())
        for h in item["payload"].get("headers", [])
    }
    subject, sender = headers.get("subject", ""), headers.get("from", "")
    return dict(
        id=mid,
        subject=subject,
        sender=sender,
        date=headers.get("date", ""),
        category=classify(subject),
        threadId=item.get("threadId", ""),
        messageId=headers.get("message-id", ""),
        references=headers.get("references", ""),
        replyTo=parseaddr(headers.get("reply-to") or sender)[1],
    )


@router.post("/search")
def search(data: Search):
    enabled("gmail")
    require(data.query.strip(), "Enter a scoped Gmail query.")
    query = urlencode(dict(q=data.query.strip(), maxResults=15))
    return [
        metadata(m["id"])
        for m in google("gmail", "GET", "messages?" + query, None).get("messages", [])[
            :15
        ]
    ]


class Body(BaseModel):
    id: str
    consent: bool = Field(strict=True)


def plain(part):
    if part.get("filename") or part.get("mimeType") == "message/rfc822":
        return
    if part.get("mimeType") == "text/plain":
        data = part.get("body", {}).get("data", "")
        if data:
            yield base64.urlsafe_b64decode(data[:120000] + "===").decode(
                "utf8", "replace"
            )
    for child in part.get("parts", []):
        yield from plain(child)


@router.post("/body")
def body(data: Body):
    enabled("gmail")
    require(data.consent)
    item = google(
        "gmail", "GET", "messages/" + identifier(data.id) + "?format=full", None
    )
    return {"text": "\n".join(plain(item["payload"]))[:50000]}


class Lookup(BaseModel):
    event: str


@router.post("/event")
def lookup(data: Lookup):
    enabled("calendar")
    event = google(
        "calendar", "GET", "calendars/primary/events/" + identifier(data.event), None
    )
    if event.get("status") in ("missing", "cancelled"):
        return {"status": event["status"]}
    start = event.get("start", {}).get("dateTime")
    end = event.get("end", {}).get("dateTime")
    require(
        start
        and end
        and event.get("etag")
        and not event.get("recurrence")
        and not event.get("recurringEventId")
        and event.get("organizer", {}).get("self"),
        "Choose a single timed event you organize.",
    )
    interval(Window(start=start, end=end))
    return dict(
        title=event.get("summary", ""),
        start=start,
        end=end,
        etag=event["etag"],
        guests=[
            a.get("email", "?") for a in event.get("attendees", []) if not a.get("self")
        ],
    )


class Window(BaseModel):
    start: str = ""
    end: str = ""


def interval(data):
    require(
        instant(data.start) and instant(data.end),
        "Use valid dates with explicit UTC offsets.",
    )
    try:
        start, end = (datetime.fromisoformat(v) for v in (data.start, data.end))
        require(
            start.utcoffset() is not None
            and end.utcoffset() is not None
            and start < end
        )
    except ValueError:
        raise HTTPException(422, "Choose valid start and end times.") from None


@router.post("/busy")
def busy(data: Window):
    enabled("calendar")
    interval(data)
    result = google(
        "calendar",
        "POST",
        "freeBusy",
        dict(timeMin=data.start, timeMax=data.end, items=[dict(id="primary")]),
    )
    cal = result.get("calendars", {}).get("primary", {})
    if cal.get("errors") or "busy" not in cal:
        raise HTTPException(502, "Availability unavailable.")
    return cal["busy"]


class Action(Window):
    model_config = ConfigDict(extra="forbid")
    action: Literal["draft", "send", "create", "move", "cancel"]
    to: str = ""
    subject: str = ""
    body: str = ""
    attachment: str = Field(default="", max_length=7_000_000)
    filename: str = ""
    title: str = ""
    event: str = ""
    etag: str = ""
    reply: str = ""
    threadId: str = ""
    messageId: str = ""
    references: str = ""


def pdf_bytes(p):
    require(bool(p.attachment) == bool(p.filename))
    if not p.attachment:
        return None
    require(
        p.filename.lower().endswith(".pdf")
        and p.filename.isprintable()
        and "/" not in p.filename
        and chr(92) not in p.filename
    )
    try:
        content = base64.b64decode(p.attachment, validate=True)
    except ValueError:
        raise HTTPException(422, "Invalid attachment.") from None
    require(
        content.startswith(b"%PDF-") and len(content) <= 5 * 1024**2,
        "Choose a PDF up to 5 MiB.",
    )
    return content


def request_for(p):
    if p.action in ("draft", "send"):
        require(
            re.fullmatch(r"[a-zA-Z0-9_+.%'-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", p.to),
            "Enter one email address.",
        )
        require(
            p.subject.strip() and p.body.strip() and not re.search(r"[\r\n]", p.subject)
        )
        msg = EmailMessage()
        msg["To"], msg["Subject"] = p.to, p.subject
        if p.reply:
            identifier(p.reply)
            identifier(p.threadId)
            require(
                re.fullmatch(r"<[^<>\s]+>", p.messageId)
                and re.fullmatch(r"(?:<[^<>\s]+>[ \t]*)*", p.references)
            )
            msg["In-Reply-To"] = p.messageId
            msg["References"] = (p.references + " " + p.messageId).strip()
        else:
            require(not (p.threadId or p.messageId or p.references))
        msg.set_content(p.body)
        content = pdf_bytes(p)
        if content:
            msg.add_attachment(
                content, maintype="application", subtype="pdf", filename=p.filename
            )
        raw = dict(raw=base64.urlsafe_b64encode(msg.as_bytes()).decode())
        if p.reply:
            raw["threadId"] = p.threadId
        if p.action == "draft":
            return "gmail", "POST", "drafts", dict(message=raw)
        return "gmail", "POST", "messages/send", raw
    path = "calendars/primary/events"
    if p.action == "cancel":
        return (
            "calendar",
            "DELETE",
            path + "/" + identifier(p.event) + "?sendUpdates=all",
            None,
        )
    interval(p)
    data = dict(start=dict(dateTime=p.start), end=dict(dateTime=p.end))
    if p.action == "move":
        require(re.fullmatch(r"[A-Za-z0-9_-]+", p.event), "Enter the Google event ID.")
        return "calendar", "PATCH", path + "/" + p.event + "?sendUpdates=all", data
    require(p.title.strip(), "Enter an event title.")
    if p.event:
        require(re.fullmatch("[a-v0-9]{5,1024}", p.event))
        data["id"] = p.event
    return "calendar", "POST", path, dict(**data, summary=p.title)


def digest(payload):
    return hashlib.sha256(payload.model_dump_json().encode()).digest()


@router.post("/preview")
def preview(payload: Action):
    service = request_for(payload)[0]
    token = secrets.token_urlsafe(32)
    with lock:
        etag = None
        previous = None
        enabled(service)
        if service == "gmail" and payload.reply:
            original = metadata(payload.reply)
            require(
                all(
                    original[k] == getattr(payload, k)
                    for k in ("threadId", "messageId", "references", "subject")
                ),
                "Message changed. Search and review the original again.",
            )
        if payload.action in ("move", "cancel"):
            previous = lookup(Lookup(event=payload.event))
            etag = previous.get("etag")
            if not etag or (payload.etag and payload.etag != etag):
                raise HTTPException(
                    409,
                    "Calendar changed. Check the remote event and reconcile before continuing.",
                )
        approvals.clear()
        approvals[token] = (time.monotonic() + 300, digest(payload), etag)
        duplicate = read("attempts").get(digest(payload).hex())
    return dict(token=token, duplicate=duplicate, previous=previous)


class Confirmation(BaseModel):
    token: str
    payload: Action
    repeat: bool = Field(default=False, strict=True)


@router.post("/confirm")
def confirm(data: Confirmation):
    with lock:
        approval = approvals.pop(data.token, None)
        if (
            not approval
            or approval[0] < time.monotonic()
            or approval[1] != digest(data.payload)
        ):
            raise HTTPException(
                409,
                "Review again. This confirmation expired, changed or was already used.",
            )
        args = request_for(data.payload)
        enabled(args[0])
        if approval[2]:
            args = (*args, approval[2])
        attempts = read("attempts")
        key = approval[1].hex()
        if key in attempts and not data.repeat:
            raise HTTPException(
                409,
                "Matching operation already attempted. Check Google and review again.",
            )
        last = dict(
            action=data.payload.action,
            at=datetime.now(timezone.utc).isoformat(),
            status="unknown",
        )
        if args[0] == "calendar":
            last["event"] = data.payload.event
        attempts[key] = last.copy()
        write("attempts", attempts)
        write("last", last)
        try:
            result = google(*args)
            if data.payload.action == "cancel":
                result = {"id": data.payload.event}
            if not result.get("id"):
                raise ValueError
            if args[0] == "calendar":
                if data.payload.event and result["id"] != data.payload.event:
                    raise ValueError
                if data.payload.action != "cancel":
                    actual = Window(
                        start=result.get("start", {}).get(
                            "dateTime", data.payload.start
                        ),
                        end=result.get("end", {}).get("dateTime", data.payload.end),
                    )
                    interval(actual)
                    last.update(
                        start=actual.start, end=actual.end, etag=result.get("etag", "")
                    )
        except Exception as exc:
            if isinstance(exc, HTTPException) and exc.status_code == 409:
                attempts[key] = dict(last, status="rejected")
                write("attempts", attempts)
                write("last", attempts[key])
                raise
            raise HTTPException(
                502,
                "Outcome unknown. Check Google before taking further action. No automatic retry.",
            ) from None
        last.update(status="completed", id=result["id"])
        attempts[key] = last
        write("attempts", attempts)
        write("last", last)
        return last


class Assist(BaseModel):
    model_config = ConfigDict(extra="forbid")
    url: str
    filename: str = ""
    attachment: str = Field(default="", max_length=7_000_000)
    name: str = ""
    email: str = ""
    location: str = ""


HOSTS = {
    "jobs.lever.co",
    "jobs.eu.lever.co",
    "boards.greenhouse.io",
    "job-boards.greenhouse.io",
    "job-boards.eu.greenhouse.io",
}


def supported(url):
    try:
        u = urlsplit(url)
        return u.scheme == "https" and u.netloc in HOSTS and u.path.strip("/")
    except ValueError:
        return False


def target(url):
    require(supported(url), "Use a direct Greenhouse or Lever HTTPS posting.")
    parts = urlsplit(url)
    path = parts.path
    if parts.netloc.endswith("lever.co") and not path.rstrip("/").endswith("/apply"):
        path = path.rstrip("/") + "/apply"
    return parts._replace(path=path).geturl()


@router.post("/assist/preview")
def assist_preview(data: Assist):
    url = target(data.url)
    pdf_bytes(data)
    token = secrets.token_urlsafe(32)
    with lock:
        enabled("browser")
        approvals.clear()
        approvals[token] = (time.monotonic() + 300, digest(data))
    return dict(token=token, target=url)


class AssistConfirmation(BaseModel):
    payload: Assist
    confirmed: bool = Field(strict=True)
    token: str


@router.post("/assist")
def assist(review: AssistConfirmation):
    data = review.payload
    with lock:
        enabled("browser")
        approval = approvals.pop(review.token, None)
        if (
            not review.confirmed
            or not approval
            or approval[0] < time.monotonic()
            or approval[1] != digest(data)
        ):
            raise HTTPException(409, "Review this posting, fields and file again.")
    url = target(data.url)
    pdf = pdf_bytes(data)
    ready, stop = threading.Event(), threading.Event()
    result = {}

    def run():
        try:
            from playwright.sync_api import sync_playwright

            with sync_playwright() as pw:
                browser = pw.chromium.launch(headless=False)
                page = browser.new_page()
                host = urlsplit(data.url).netloc

                def guard(route):
                    req = route.request
                    if stop.is_set() or (
                        req.is_navigation_request()
                        and (
                            urlsplit(req.url).scheme != "https"
                            or urlsplit(req.url).netloc != host
                        )
                    ):
                        return route.abort()
                    route.continue_()

                page.route("**/*", guard)

                def check_target():
                    current = page.url
                    if (
                        stop.is_set()
                        or not supported(current)
                        or urlsplit(current) != urlsplit(url)
                    ):
                        raise ValueError("Posting redirected or session canceled")

                if stop.is_set():
                    return
                page.goto(url, wait_until="domcontentloaded", timeout=30000)
                check_target()
                first, _, last = data.name.strip().partition(" ")
                fields = [
                    ("input[name=name],input[autocomplete=name]", data.name),
                    ("input#first_name,input[autocomplete=given-name]", first),
                    ("input#last_name,input[autocomplete=family-name]", last),
                    (
                        "input#email,input[name=email],input[autocomplete=email]",
                        data.email,
                    ),
                    ("input#location,input[name=location]", data.location),
                ]
                page.locator("input:visible").first.wait_for(timeout=10000)
                count = 0
                for selector, value in fields:
                    loc = page.locator(selector)
                    if (
                        value
                        and loc.count() == 1
                        and loc.is_visible()
                        and loc.is_editable()
                        and not loc.input_value()
                    ):
                        check_target()
                        loc.fill(value, timeout=3000)
                        count += 1
                attached = False
                if pdf:
                    # Bind to the specific element so navigation cannot retarget an upload.
                    files = page.locator(
                        "input[type=file]#resume,input[type=file][name=resume],"
                        'input[type=file][name="job_application[resume]"]'
                    )
                    if files.count() == 1:
                        upload = files.element_handle(timeout=3000)
                        if upload and upload.is_enabled() and not upload.input_value():
                            check_target()
                            upload.set_input_files(
                                dict(
                                    name=data.filename,
                                    mimeType="application/pdf",
                                    buffer=pdf,
                                ),
                                timeout=3000,
                            )
                            attached = True
                result.update(filled=count, attached=attached)
                ready.set()
                while (
                    browser.is_connected() and not page.is_closed() and not stop.wait(1)
                ):
                    page.wait_for_timeout(100)
                browser.close()
        except Exception:
            result["error"] = True
        finally:
            ready.set()
            with lock:
                sessions.discard(stop)

    with lock:
        enabled("browser")
        if sessions:
            raise HTTPException(409, "Close the existing assisted browser first.")
        sessions.add(stop)
    threading.Thread(target=run, daemon=True).start()
    if not ready.wait(50) or "filled" not in result:
        stop.set()
        raise HTTPException(
            503,
            "Form assistance stopped. Some fields or files may already have reached the site. Check the posting and Playwright before continuing manually.",
        )
    return result
