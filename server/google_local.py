"""Local desktop OAuth. Tokens never enter app state or browser storage."""

import base64
import hashlib
import json
import os
import secrets
import tempfile
import threading
import time
from pathlib import Path
from urllib.parse import urlencode

import httpx
from fastapi import HTTPException

SCOPES = {
    "gmail": "gmail.readonly gmail.compose",
    "recruitmail": "gmail.readonly",
    "calendar": "calendar.freebusy calendar.events.owned",
}
BASE = {
    "gmail": "https://gmail.googleapis.com/gmail/v1/users/me/",
    "recruitmail": "https://gmail.googleapis.com/gmail/v1/users/me/",
    "calendar": "https://www.googleapis.com/calendar/v3/",
}
lock = threading.RLock()
pending = {}


def folder():
    path = (
        Path(os.getenv("APPLYTRELLIS_HOME", "~/.applytrellis")).expanduser()
        / "connections"
    )
    path.mkdir(mode=0o700, parents=True, exist_ok=True)
    path.chmod(0o700)
    return path


def read(name):
    path = folder() / name
    return json.loads(path.read_text()) if path.exists() else {}


def write(name, value):
    with tempfile.NamedTemporaryFile(dir=folder(), mode="w", delete=False) as f:
        json.dump(value, f)
    os.replace(f.name, folder() / name)


def enabled(service):
    if service == "recruitmail":
        return  # Explicit OAuth per recruiter account, with a separate token.
    if read("enabled").get(service) is not True:
        raise HTTPException(403, "Enable this service in Connections first.")


def vault():
    # Select a native provider directly. Third-party keyring plugins may store plaintext.
    import sys

    if sys.platform == "darwin":
        from keyring.backends.macOS import Keyring
    elif sys.platform == "win32":
        from keyring.backends.Windows import WinVaultKeyring as Keyring
    elif sys.platform.startswith("linux"):
        from keyring.backends.SecretService import Keyring
    else:
        raise RuntimeError
    return Keyring()


def storage_error():
    return HTTPException(
        409,
        "OS credential storage unavailable or locked. Check keyring setup in docs/integrations.md.",
    )


def file_mode():
    return os.name == "posix" and os.getenv("APPLYTRELLIS_TOKEN_STORAGE") == "file"


def account(service):
    return hashlib.sha256(str(folder().resolve()).encode()).hexdigest() + "-" + service


def store_token(service, token):
    old = read(service)
    if old and bool(old.get("vault")) == file_mode():
        raise HTTPException(
            409, "Disconnect the existing service before switching token storage."
        )
    if file_mode():
        write(service, token)
        return
    try:
        provider = vault()
        write(service, {"vault": True, "pending": True})
        provider.set_password("ApplyTrellis", account(service), json.dumps(token))
        write(service, {"vault": True})
    except Exception:
        raise storage_error() from None


def load_token(service):
    marker = read(service)
    if not marker:
        return {}
    if not marker.get("vault"):
        if not file_mode():
            raise HTTPException(
                409,
                "Legacy file token disabled. Disconnect and reconnect with OS storage.",
            )
        return marker
    try:
        return json.loads(vault().get_password("ApplyTrellis", account(service)))
    except Exception:
        raise storage_error() from None


def remove_token(service):
    if read(service).get("vault"):
        try:
            provider = vault()
            if provider.get_password("ApplyTrellis", account(service)) is not None:
                provider.delete_password("ApplyTrellis", account(service))
        except Exception:
            raise storage_error() from None
    (folder() / service).unlink(missing_ok=True)


def credentials():
    client = os.getenv("APPLYTRELLIS_GOOGLE_CLIENT_ID")
    secret = os.getenv("APPLYTRELLIS_GOOGLE_CLIENT_SECRET")
    if not client or not secret:
        raise HTTPException(
            409,
            "Configure the Google desktop OAuth client first. See docs/integrations.md.",
        )
    return dict(client_id=client, client_secret=secret)


def redirect():
    return (
        "http://127.0.0.1:"
        + os.getenv("APPLYTRELLIS_GOOGLE_PORT", "8765")
        + "/api/v1/connections/callback"
    )


def begin(service, callback_uri=None):
    state, verifier = secrets.token_urlsafe(32), secrets.token_urlsafe(48)
    challenge = (
        base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest())
        .decode()
        .rstrip("=")
    )
    params = dict(
        client_id=credentials()["client_id"],
        redirect_uri=callback_uri or redirect(),
        response_type="code",
        scope=" ".join(
            "https://www.googleapis.com/auth/" + s for s in SCOPES[service].split()
        ),
        state=state,
        code_challenge=challenge,
        code_challenge_method="S256",
        access_type="offline",
        prompt="consent select_account",
    )
    if not file_mode():
        try:
            vault().get_password("ApplyTrellis", account(service))
        except Exception:
            raise storage_error() from None
    with lock:
        enabled(service)
        for old, entry in list(pending.items()):
            if entry[0] < time.monotonic() or entry[1] == service:
                del pending[old]
        pending[state] = (time.monotonic() + 600, service, verifier, params["redirect_uri"])
    return {"url": "https://accounts.google.com/o/oauth2/v2/auth?" + urlencode(params)}


def exchange(**params):
    try:
        r = httpx.post(
            "https://oauth2.googleapis.com/token",
            data={**credentials(), **params},
            timeout=15,
        )
        r.raise_for_status()
        result = r.json()
        result["expires"] = time.time() + int(result["expires_in"]) - 90
        return result
    except (httpx.HTTPError, KeyError, ValueError):
        raise HTTPException(
            409, "Google authorization failed. Reconnect the service."
        ) from None


def finish(state, code):
    with lock:
        item = pending.pop(state, None)
        if not item or item[0] < time.monotonic() or not code:
            raise HTTPException(400, "Authorization canceled or expired.")
        _, service, verifier, callback_uri = item
        enabled(service)
        token = exchange(
            grant_type="authorization_code",
            code=code,
            code_verifier=verifier,
            redirect_uri=callback_uri,
        )
        if not token.get("refresh_token"):
            raise HTTPException(409, "Offline access was not granted.")
        store_token(service, token)
        return service


def google(service, method, path, data, etag=None):
    with lock:
        enabled(service)
        token = load_token(service)
        if not token:
            raise HTTPException(409, "Connect " + service + " first.")
        if token["expires"] <= time.time():
            token.update(
                exchange(
                    grant_type="refresh_token", refresh_token=token["refresh_token"]
                )
            )
            store_token(service, token)
    try:
        r = httpx.request(
            method,
            BASE[service] + path,
            json=data,
            headers={
                "Authorization": "Bearer " + token["access_token"],
                **({"If-Match": etag} if etag else {}),
            },
            timeout=20,
        )
        if method == "GET" and service == "calendar" and r.status_code in (404, 410):
            return {"status": "missing"}
        if r.status_code == 412:
            raise HTTPException(
                409,
                "Calendar changed after review. Check the Google event before continuing.",
            )
        if 400 <= r.status_code < 500 and r.status_code != 408:
            raise HTTPException(
                409,
                f"Google rejected the request ({r.status_code}). Check permissions and inputs.",
            )
        r.raise_for_status()
        return {} if r.status_code == 204 else r.json()
    except (httpx.HTTPError, ValueError):
        raise HTTPException(502, "Google response unavailable.") from None
