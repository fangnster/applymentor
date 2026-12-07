"""Validate version-one exports and preserve the current workspace before replacement."""

import json
import os
import re
import tempfile
from datetime import datetime
from pathlib import Path
from uuid import uuid4
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import HTTPException


def instant(v):
    if not string(v) or not re.fullmatch(
        r"\d{4}-\d\d-\d\d[T ]\d\d:\d\d(?::\d\d(?:\.\d{1,6})?)?(?:Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00))",
        v,
    ):
        return False
    try:
        datetime.fromisoformat(v.replace("Z", "+00:00"))
        return True
    except ValueError:
        return False


def zone(v):
    try:
        return string(v) and bool(ZoneInfo(v))
    except (ValueError, ZoneInfoNotFoundError):
        return False


def string(v):
    return isinstance(v, str)


def boolean(v):
    return type(v) is bool


def count(v):
    return type(v) is int and 0 <= v <= 2**53 - 1


def one_of(options):
    return lambda v: string(v) and v in options.split()


def array(check):
    return lambda v: isinstance(v, list) and all(check(x) for x in v)


def mapping(check):
    return lambda v: (
        isinstance(v, dict)
        and all(
            k not in ("__proto__", "constructor", "prototype") and check(x)
            for k, x in v.items()
        )
    )


def strings(names):
    return dict.fromkeys(names.split(), string)


def record(required, **optional):
    checks = {**required, **optional}
    return lambda v: (
        isinstance(v, dict)
        and required.keys() <= v.keys() <= checks.keys()
        and all(checks[k](x) for k, x in v.items())
    )


def unique(rows):
    return len({r["id"] for r in rows}) == len(rows) and all(
        r["id"].strip() for r in rows
    )


def interview(v):
    return record(
        {"id": string, "title": string, "start": instant, "end": instant, "zone": zone},
        event=string,
        etag=string,
    )(v) and datetime.fromisoformat(
        v["start"].replace("Z", "+00:00")
    ) < datetime.fromisoformat(v["end"].replace("Z", "+00:00"))


kind = one_of("Resume Letter Answers")
stage = one_of(
    "New Saved Preparing Review Uncertain Applied Screen Assessment Interview Offer Accepted Rejected Withdrawn Archived"
)
evidence = record({"text": string, "source": string, "confirmed": boolean})
proof = record(
    {"term": string, "sources": array(string)},
    priority=one_of("required preferred other"),
    group=string,
)
document = record(
    {"kind": kind, "text": string, "at": instant},
    evidence=array(evidence),
    requirements=array(proof),
    includeOriginal=boolean,
    stale=boolean,
)
attachment = record(
    {
        "name": string,
        "sha256": lambda v: string(v) and bool(re.fullmatch("[0-9a-fA-F]{64}", v)),
        "size": count,
    }
)
suggestion = record(
    {"id": string, "text": string, "category": string, "at": instant, "stale": boolean},
    fingerprint=string,
)
mail = record(
    strings("id subject sender date category"),
    **strings("threadId messageId references replyTo"),
    confirmed=boolean,
)
posting = {
    **strings("location url platform requisitionId sourceUrl sourceStatus"),
    "closingDate": lambda v: (
        string(v) and (not v or instant(v + "T00:00Z" if len(v) == 10 else v))
    ),
    "closed": boolean,
    "links": array(string),
    "sources": array(string),
}
history = record({"jd": string, "at": instant}, title=string, company=string, **posting)


def nullable_time(v):
    return v is None or instant(v)


def local_time(v):
    return string(v) and (
        not v
        or bool(re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?", v))
        and instant(v + "Z")
    )


job = record(
    {
        "id": lambda v: (
            string(v)
            and bool(re.fullmatch("[a-zA-Z0-9_-]+", v))
            and v not in ("constructor", "prototype", "__proto__")
        ),
        "title": string,
        "company": string,
        "jd": string,
        "status": stage,
    },
    **posting,
    **strings(
        "material submitted submittedJD analysis feedback track reply googleEventId submissionNote"
    ),
    eligibility=lambda v: v == "" or one_of("yes no")(v),
    verified=boolean,
    invite=boolean,
    followPaused=boolean,
    stale=boolean,
    submittedAt=instant,
    checkedAt=instant,
    when=nullable_time,
    followLocal=local_time,
    followAt=nullable_time,
    events=array(string),
    history=array(history),
    versions=array(document),
    submittedDocuments=array(document),
    submittedEvidence=array(evidence),
    resumeEvidence=array(evidence),
    decision=lambda v: v=="" or one_of("apply verify pass")(v), decisionNote=string,practiceCount=count,safetyHold=boolean,fieldNote=string,noteTrack=string,noteTopic=string,noteBasis=string,
    resumeChinese=boolean,
    includeOriginal=boolean,
    practice=record(
        dict(
            **strings("focus claim answer response previous"),
            submitted=boolean,
            checks=array(string),
        ),
        followQuestion=string,
        questionLanguage=one_of("en zh auto"),
    ),
    submittedVersion=count,
    activeDraft=kind,
    drafts=record({}, **strings("Resume Letter Answers")),
    interviews=lambda v: array(interview)(v) and unique(v),
    submittedAttachments=array(attachment),
    snapshotFormat=lambda v: count(v) and v == 2,
    aiSuggestions=lambda v: array(suggestion)(v) and unique(v),
)
profile = record(
    dict(
        **strings("name email resume location tracks"),
        visa=one_of("yes no unknown"),
        confirmed=boolean,
    ),
    preferences=string,
    experience=string,
)
portal = record(strings("site id"), **strings("account url status version next at"))
workspace = record(
    {
        "profile": profile,
        "jobs": array(job),
        "evidence": array(evidence),
        "tasks": array(record({"text": string, "done": boolean}, source=string)),
        "companies": array(string),
        "portals": array(portal),
    },
    started=boolean,
    hideGuide=boolean,
    demoIndex=count,
    mailByJob=mapping(array(mail)),
    scanCursors=mapping(string),
    hiddenScans=array(string),
    searchPreset=record(
        dict(
            **strings("query location board"),
            scope=one_of("smart title all"),
            source=one_of("greenhouse lever ashby"),
            selected=array(string),
        ),track=string
    ),
)


def valid_backup(value):
    if not record({"version": lambda v: count(v) and v == 1, "state": workspace})(
        value
    ):
        return False
    s = value["state"]
    return (
        unique(s["jobs"])
        and unique(s["portals"])
        and set(s.get("mailByJob", {})) <= {j["id"] for j in s["jobs"]}
        and all(unique(rows) for rows in s.get("mailByJob", {}).values())
    )


def snapshot(state):
    home = Path(os.getenv("APPLYTRELLIS_HOME", "~/.applytrellis")).expanduser()
    directory = (home / "backups").resolve()
    if directory.is_relative_to(Path(__file__).resolve().parents[1]):
        raise OSError("Backups must be outside the repository")
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    path = (
        directory / f"before-restore-{datetime.now():%Y%m%d-%H%M%S}-{uuid4().hex}.json"
    )
    with tempfile.NamedTemporaryFile(
        dir=directory, delete=False, mode="w", encoding="utf-8"
    ) as tmp:
        try:
            json.dump({"version": 1, "state": state}, tmp, allow_nan=False)
            tmp.flush()
            os.fsync(tmp.fileno())
            os.replace(tmp.name, path)
        except Exception:
            Path(tmp.name).unlink(missing_ok=True)
            raise
    return str(path)


def restore(conn, value):
    """Caller holds the workspace revision lock and commits both changes together."""
    if not valid_backup(value):
        raise HTTPException(422, "Invalid or unsupported workspace backup.")
    row = conn.execute("SELECT value FROM workspace WHERE id=1").fetchone()
    try:
        old = json.loads(row[0]) if row else None
        path = snapshot(old) if old else None
    except (OSError, ValueError) as exc:
        raise HTTPException(
            500, "Could not preserve the current workspace. Restore cancelled."
        ) from exc
    conn.execute(
        "INSERT OR REPLACE INTO workspace VALUES(1,?)", (json.dumps(value["state"]),)
    )
    return path
