import base64
from email import message_from_bytes, policy

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from server import integrations as mod


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("APPLYTRELLIS_HOME", str(tmp_path))
    monkeypatch.setenv("APPLYTRELLIS_TOKEN_STORAGE", "file")
    app = FastAPI()
    app.include_router(mod.router)
    mod.write("enabled", dict(gmail=True, calendar=True, browser=True))
    return TestClient(app)


def post(client, path, data):
    return client.post("/connections/" + path, json=data)


mail = dict(
    action="send",
    to="person@example.org",
    subject="Hello",
    body="Thanks",
    filename="resume.pdf",
    attachment=base64.b64encode(b"%PDF-example").decode(),
)


def test_bound_one_use_and_attachment(client, monkeypatch):
    calls = []
    monkeypatch.setattr(
        mod, "google", lambda *args: calls.append(args) or {"id": "sent"}
    )
    token = post(client, "preview", mail).json()["token"]
    assert (
        post(
            client, "confirm", dict(token=token, payload=dict(mail, subject="changed"))
        ).status_code
        == 409
    )
    assert not calls
    token = post(client, "preview", mail).json()["token"]
    data = dict(token=token, payload=mail)
    assert post(client, "confirm", data).is_success
    assert post(client, "confirm", data).status_code == 409
    assert len(calls) == 1
    msg = message_from_bytes(
        base64.urlsafe_b64decode(calls[0][-1]["raw"]), policy=policy.default
    )
    assert msg["To"] == mail["to"]
    assert next(msg.iter_attachments()).get_filename() == "resume.pdf"


def test_uncertain(client, monkeypatch):
    def timeout(*args):
        raise TimeoutError

    monkeypatch.setattr(mod, "google", timeout)
    token = post(client, "preview", mail).json()["token"]
    data = dict(token=token, payload=mail)
    assert post(client, "confirm", data).status_code == 502
    assert post(client, "confirm", data).status_code == 409
    assert client.get("/connections").json()["last"]["status"] == "unknown"


def test_validation(client):
    for bad in [
        dict(mail, to="a@example.org,b@example.org"),
        dict(mail, subject="X\nBcc: bad"),
        dict(action="create", title="Test", start="2026-01-02", end="2026-01-01"),
    ]:
        assert post(client, "preview", bad).status_code == 422
    for url in [
        "https://jobs.lever.co.example.org/x",
        "http://jobs.lever.co/x",
        "https://jobs.lever.co@localhost/x",
    ]:
        assert post(client, "assist", dict(url=url, confirmed=True)).status_code == 422
    assert client.get("/connections/callback?state=wrong&code=bad").status_code == 400


def test_calendar_patch(client, monkeypatch):
    calls = []
    monkeypatch.setattr(
        mod,
        "google",
        lambda *args: (
            calls.append(args)
            or {
                "id": "abc",
                "etag": "v1",
                "organizer": {"self": True},
                "start": {"dateTime": "2027-01-01T08:00:00Z"},
                "end": {"dateTime": "2027-01-01T09:00:00Z"},
            }
        ),
    )
    event = dict(
        action="move",
        event="abc",
        start="2027-01-01T10:00:00Z",
        end="2027-01-01T11:00:00Z",
    )
    token = post(client, "preview", event).json()["token"]
    assert post(client, "confirm", dict(token=token, payload=event)).is_success
    assert calls[1][1] == "PATCH" and calls[1][-1] == "v1"
    assert set(calls[1][-2]) == {"start", "end"}


def test_sync(client, monkeypatch):
    def fake(service, method, url, data):
        if "format=metadata" in url:
            return {
                "payload": {
                    "headers": [{"name": "Subject", "value": "Interview invitation"}]
                }
            }
        assert "q=" in url
        return {"messages": [{"id": "abc"}]}

    monkeypatch.setattr(mod, "google", fake)
    assert post(client, "search", {"query": "  "}).status_code == 422
    assert (
        post(client, "search", {"query": "example.org"}).json()[0]["category"]
        == "interview"
    )


def test_oauth_single_use_private_storage(client, monkeypatch):
    from urllib.parse import parse_qs, urlsplit

    from server import google_local as oauth

    monkeypatch.setenv("APPLYTRELLIS_GOOGLE_CLIENT_ID", "client")
    monkeypatch.setenv("APPLYTRELLIS_GOOGLE_CLIENT_SECRET", "secret")
    monkeypatch.setattr(oauth, "exchange", lambda **kw: {"refresh_token": "private"})
    url = post(client, "connect/gmail", {}).json()["url"]
    params = parse_qs(urlsplit(url).query)
    assert params["code_challenge_method"] == ["S256"]
    assert "calendar" not in params["scope"][0]
    callback = "/connections/callback?code=test&state=" + params["state"][0]
    assert client.get(callback).is_success
    assert client.get(callback).status_code == 400
    assert (oauth.folder() / "gmail").stat().st_mode & 0o777 == 0o600
    assert "private" not in client.get("/connections").text
    mod.clear_data()
    assert not client.get("/connections").json()["gmail"]


def test_busy_error_never_looks_free(client, monkeypatch):
    monkeypatch.setattr(
        mod, "google", lambda *args: {"calendars": {"primary": {"errors": [{}]}}}
    )
    assert (
        post(
            client,
            "busy",
            dict(start="2027-01-01T10:00:00Z", end="2027-01-01T11:00:00Z"),
        ).status_code
        == 502
    )


def test_expired_or_changed_attachment(client, monkeypatch):
    monkeypatch.setattr(mod, "google", lambda *args: pytest.fail("unexpected write"))
    token = post(client, "preview", mail).json()["token"]
    changed = dict(mail, attachment=base64.b64encode(b"%PDF-other").decode())
    assert (
        post(client, "confirm", dict(token=token, payload=changed)).status_code == 409
    )
    token = post(client, "preview", mail).json()["token"]
    mod.approvals[token] = (0, mod.approvals[token][1])
    assert post(client, "confirm", dict(token=token, payload=mail)).status_code == 409


@pytest.mark.parametrize("case", ["plain", "pdf", "redirect", "ambiguous"])
def test_assist_visible_no_submission(client, monkeypatch, case):
    import sys
    from types import SimpleNamespace
    from unittest.mock import MagicMock

    pw = MagicMock()
    browser = pw.chromium.launch.return_value
    browser.is_connected.return_value = False
    page = browser.new_page.return_value
    page.url = "https://jobs.lever.co/example/abc/apply"
    field = page.locator.return_value
    field.count.return_value = 1
    field.input_value.return_value = ""
    monkeypatch.setitem(
        sys.modules,
        "playwright.sync_api",
        SimpleNamespace(sync_playwright=lambda: MagicMock(__enter__=lambda self: pw)),
    )
    data = dict(url="https://jobs.lever.co/example/abc", email="person@example.org")
    assert post(client, "assist", data).status_code == 422
    if case != "plain":
        data.update(filename="resume.pdf", attachment=mail["attachment"])
    upload = field.element_handle.return_value
    upload.input_value.return_value = ""
    upload.is_enabled.return_value = True
    if case == "redirect":
        upload.input_value.side_effect = lambda: (
            setattr(page, "url", "https://jobs.lever.co/other/apply") or ""
        )
    if case == "ambiguous":
        field.count.side_effect = [1, 2]
    preview = post(client, "assist/preview", data).json()
    assert preview["target"].endswith("/abc/apply")
    request = dict(payload=data, confirmed=True, token=preview["token"])
    response = post(client, "assist", request)
    assert post(client, "assist", request).status_code == 409
    if case == "redirect":
        assert response.status_code == 503
        upload.set_input_files.assert_not_called()
        return
    assert response.json() == {"filled": 1, "attached": case == "pdf"}
    if case == "pdf":
        assert upload.set_input_files.call_args.args[0]["buffer"] == b"%PDF-example"
    else:
        upload.set_input_files.assert_not_called()
    pw.chromium.launch.assert_called_once_with(headless=False)
    assert page.goto.call_args.args[0].endswith("/abc/apply")
    field.fill.assert_called_once_with(data["email"], timeout=3000)
    field.click.assert_not_called()
    page.click.assert_not_called()
    page.keyboard.press.assert_not_called()


def test_os_vault_and_disconnect(client, monkeypatch):
    from unittest.mock import MagicMock

    from server import google_local as oauth

    vault = MagicMock()
    monkeypatch.setattr(oauth, "vault", lambda: vault)
    monkeypatch.delenv("APPLYTRELLIS_TOKEN_STORAGE", raising=False)
    oauth.store_token("gmail", {"refresh_token": "private-value"})
    assert "private-value" not in (oauth.folder() / "gmail").read_text()
    vault.get_password.return_value = vault.set_password.call_args.args[2]
    assert oauth.load_token("gmail")["refresh_token"] == "private-value"
    assert post(client, "disconnect/gmail", {}).is_success
    vault.delete_password.assert_called_once()


def test_no_silent_fallback(client, monkeypatch):
    from server import google_local as oauth

    monkeypatch.delenv("APPLYTRELLIS_TOKEN_STORAGE", raising=False)
    monkeypatch.setattr(
        oauth, "vault", lambda: (_ for _ in ()).throw(RuntimeError("sensitive error"))
    )
    with pytest.raises(mod.HTTPException) as error:
        oauth.store_token("gmail", {"refresh_token": "private-value"})
    assert "sensitive" not in error.value.detail
    assert "private-value" not in str(oauth.read("gmail"))
    oauth.write("gmail", {"refresh_token": "legacy"})
    with pytest.raises(mod.HTTPException):
        oauth.load_token("gmail")


def test_duplicate_needs_explicit_override(client, monkeypatch):
    monkeypatch.setattr(mod, "google", lambda *args: {"id": "sent"})
    token = post(client, "preview", mail).json()["token"]
    assert post(client, "confirm", dict(token=token, payload=mail)).is_success
    review = post(client, "preview", mail).json()
    assert review["duplicate"]
    assert (
        post(client, "confirm", dict(token=review["token"], payload=mail)).status_code
        == 409
    )


def test_recurring_move_rejected(client, monkeypatch):
    monkeypatch.setattr(mod, "google", lambda *args: {"recurrence": ["weekly"]})
    event = dict(
        action="move",
        event="abc",
        start="2027-01-01T10:00:00Z",
        end="2027-01-01T11:00:00Z",
    )
    assert post(client, "preview", event).status_code == 422


def test_workspace_roundtrip_and_clear(tmp_path, monkeypatch):
    from server import google_local as oauth
    from server.main import app

    monkeypatch.setenv("APPLYTRELLIS_HOME", str(tmp_path))
    monkeypatch.setenv("APPLYTRELLIS_TOKEN_STORAGE", "file")
    api = TestClient(app, base_url="http://127.0.0.1:8765")
    oauth.store_token("gmail", {"refresh_token": "private-value"})
    workspace = {
        "profile": {"name": "Example"},
        "jobs": [{"id": "job"}],
        "mailByJob": {"job": [{"id": "message", "subject": "Interview"}]},
    }
    tag = api.get("/api/v1/state").headers["etag"]
    written = api.put("/api/v1/state", json=workspace, headers={"If-Match": tag})
    assert written.is_success
    assert api.get("/api/v1/state").json() == workspace
    assert "private-value" not in api.get("/api/v1/connections").text
    assert api.delete(
        "/api/v1/state", headers={"If-Match": written.headers["etag"]}
    ).is_success
    assert not api.get("/api/v1/connections").json()["gmail"]
    assert not api.get("/api/v1/state").json()


def test_assist_approval_binds_pdf_and_host(client):
    data = dict(
        url="https://jobs.lever.co/example/abc",
        filename="resume.pdf",
        attachment=mail["attachment"],
    )
    for change in [
        dict(url="https://jobs.lever.co/example/other"),
        dict(attachment=base64.b64encode(b"%PDF-other").decode()),
    ]:
        token = post(client, "assist/preview", data).json()["token"]
        response = post(
            client,
            "assist",
            dict(confirmed=True, token=token, payload={**data, **change}),
        )
        assert response.status_code == 409
    assert (
        post(client, "assist/preview", dict(data, filename="../resume.pdf")).status_code
        == 422
    )


def test_disabled_services(client, monkeypatch):
    mod.clear_data()
    monkeypatch.setattr(mod, "google", lambda *args: pytest.fail("external request"))
    assert not any(client.get("/connections").json()["enabled"].values())
    for path, body in [
        ("connect/gmail", {}),
        ("search", {"query": "example"}),
        ("preview", mail),
        ("busy", {}),
        ("assist/preview", {"url": "https://jobs.lever.co/example"}),
    ]:
        assert post(client, path, body).status_code == 403
    assert post(client, "enable/gmail", {"enabled": True}).is_success
    token = post(client, "preview", mail).json()["token"]
    post(client, "enable/gmail", {"enabled": False})
    assert not post(client, "confirm", dict(token=token, payload=mail)).is_success


def test_message_consent_and_reply(client, monkeypatch):
    calls = []

    def fake(service, method, path, data):
        calls.append((path, data))
        if method == "POST":
            return {"id": "sent"}
        return {
            "threadId": "thread",
            "payload": {
                "mimeType": "text/plain",
                "body": {"data": "SGVsbG8"},
                "headers": [
                    {"name": k, "value": v}
                    for k, v in {
                        "Message-ID": "<a@example.org>",
                        "References": "<b@example.org>",
                        "Subject": "Hello",
                        "From": mail["to"],
                    }.items()
                ],
            },
        }

    monkeypatch.setattr(mod, "google", fake)
    assert not post(client, "body", {"id": "abc"}).is_success
    assert not calls
    assert (
        post(client, "body", {"id": "abc", "consent": True}).json()["text"] == "Hello"
    )
    payload = dict(
        mail,
        reply="abc",
        threadId="thread",
        messageId="<a@example.org>",
        references="<b@example.org>",
    )
    token = post(client, "preview", payload).json()["token"]
    assert post(client, "confirm", dict(token=token, payload=payload)).is_success
    raw = calls[-1][1]
    msg = message_from_bytes(base64.urlsafe_b64decode(raw["raw"]))
    assert raw["threadId"] == "thread"
    assert msg["In-Reply-To"] == "<a@example.org>"
    assert msg["References"] == "<b@example.org> <a@example.org>"
    assert not post(client, "preview", dict(payload, threadId="wrong")).is_success


def test_cancel_conflict_and_reconcile(client, monkeypatch):
    calls = []

    def fake(*args):
        calls.append(args)
        if args[1] == "DELETE":
            return {}
        return dict(
            id="abc",
            etag="v2",
            organizer={"self": True},
            start={"dateTime": "2028-01-01T12:00:00Z"},
            end={"dateTime": "2028-01-01T13:00:00Z"},
        )

    monkeypatch.setattr(mod, "google", fake)
    payload = dict(action="cancel", event="abc", etag="v1")
    assert post(client, "preview", payload).status_code == 409
    payload["etag"] = post(client, "event", {"event": "abc"}).json()["etag"]
    token = post(client, "preview", payload).json()["token"]
    assert post(client, "confirm", dict(token=token, payload=payload)).is_success
    assert calls[-1][1] == "DELETE" and calls[-1][-1] == "v2"


def test_timeout_reconciliation_by_stable_id(client, monkeypatch):
    writes = []

    def fake(service, method, path, data):
        if method == "POST":
            writes.append(data)
            raise TimeoutError
        assert path.endswith("/" + writes[0]["id"])
        return dict(**writes[0], etag="version", organizer={"self": True})

    monkeypatch.setattr(mod, "google", fake)
    payload = dict(
        action="create",
        event="abc123",
        title="Example",
        start="2030-02-01T10:00:00Z",
        end="2030-02-01T11:00:00Z",
    )
    token = post(client, "preview", payload).json()["token"]
    assert (
        post(client, "confirm", dict(token=token, payload=payload)).status_code == 502
    )
    last = client.get("/connections").json()["last"]
    assert last["status"] == "unknown" and last["event"] == payload["event"]
    assert post(client, "event", {"event": last["event"]}).json()["etag"] == "version"
    assert len(writes) == 1


def test_disabling_invalidates_oauth_and_browser(client, monkeypatch):
    from urllib.parse import parse_qs, urlsplit

    from server import google_local as oauth

    monkeypatch.setenv("APPLYTRELLIS_GOOGLE_CLIENT_ID", "example")
    monkeypatch.setenv("APPLYTRELLIS_GOOGLE_CLIENT_SECRET", "example")
    monkeypatch.setattr(
        oauth, "exchange", lambda **kwargs: pytest.fail("unexpected exchange")
    )
    url = post(client, "connect/calendar", {}).json()["url"]
    state = parse_qs(urlsplit(url).query)["state"][0]
    post(client, "enable/calendar", {"enabled": False})
    assert not client.get(
        "/connections/callback?code=example&state=" + state
    ).is_success
    payload = {"url": "https://jobs.lever.co/example/abc"}
    token = post(client, "assist/preview", payload).json()["token"]
    post(client, "enable/browser", {"enabled": False})
    assert (
        post(
            client, "assist", dict(token=token, payload=payload, confirmed=True)
        ).status_code
        == 403
    )


@pytest.mark.parametrize(
    "start",
    ["2030-02-30T12:00:00Z", "2030-02-01T12:00:00", "2030-02-01T12:00:00+09:75"],
)
def test_bad_calendar_date(client, start):
    assert (
        post(
            client,
            "preview",
            dict(
                action="create",
                title="Example",
                start=start,
                end="2030-03-01T10:00:00Z",
            ),
        ).status_code
        == 422
    )


def test_google_empty_delete_and_precondition(client, monkeypatch):
    import httpx

    from server import google_local as oauth

    oauth.store_token("calendar", dict(access_token="example", expires=10**12))
    statuses = iter([204, 412, 410])

    def request(method, url, **kwargs):
        if method == "DELETE":
            assert kwargs["headers"]["If-Match"] == "version"
        return httpx.Response(next(statuses), request=httpx.Request(method, url))

    monkeypatch.setattr(oauth.httpx, "request", request)
    assert oauth.google("calendar", "DELETE", "events/abc", None, "version") == {}
    with pytest.raises(mod.HTTPException, match="changed"):
        oauth.google("calendar", "DELETE", "events/abc", None, "version")
    assert oauth.google("calendar", "GET", "events/abc", None) == {"status": "missing"}
