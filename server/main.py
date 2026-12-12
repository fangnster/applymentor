"""Single-user loopback server. Run one worker so schedules run once."""

import hashlib
import json
import logging
import os
import re
import sqlite3
from contextlib import asynccontextmanager, closing, contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from threading import Event, Thread
from uuid import uuid4

from fastapi.exceptions import RequestValidationError
from fastapi import APIRouter, FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import Field

from . import integrations, ai, backup
from .recruit_channels import router as recruiter_channels
from .recruit_artifacts import router as recruiter_artifacts
from .recruiting import RecruitingState
from .core_files import export_file, read_file
from .core_scan import Scan, endpoint, scan


@contextmanager
def db():
    home = Path(os.getenv("APPLYTRELLIS_HOME", "~/.applytrellis")).expanduser()
    home.mkdir(mode=0o700, parents=True, exist_ok=True)
    with closing(sqlite3.connect(home / "workspace.sqlite3", timeout=10)) as conn, conn:
        conn.execute("PRAGMA secure_delete=ON")
        conn.execute(
            "CREATE TABLE IF NOT EXISTS workspace(id INTEGER PRIMARY KEY, value TEXT NOT NULL)"
        )
        conn.execute(
            "CREATE TABLE IF NOT EXISTS schedules(id TEXT PRIMARY KEY, value TEXT NOT NULL)"
        )
        conn.execute(
            "CREATE TABLE IF NOT EXISTS inbox(seq INTEGER PRIMARY KEY AUTOINCREMENT, watch TEXT, identity TEXT, digest TEXT, value TEXT, UNIQUE(watch,identity))"
        )
        yield conn


def now():
    return datetime.now(timezone.utc)


def records():
    with db() as conn:
        return [
            json.loads(row[0])
            for row in conn.execute("SELECT value FROM schedules ORDER BY rowid")
        ]


def run_due():
    # Recheck each queued ID so deleting a schedule also cancels waiting work.
    with db() as conn:
        ids = conn.execute("SELECT id FROM schedules ORDER BY rowid").fetchall()
    for (identifier,) in ids:
        with db() as conn:
            row = conn.execute(
                "SELECT value FROM schedules WHERE id=?", (identifier,)
            ).fetchone()
        if not row:
            continue
        item = json.loads(row[0])
        if item.get("paused") or datetime.fromisoformat(item["nextRun"]) > now():
            continue
        try:
            item["jobs"] = scan(Scan(**item))["jobs"]
            item["error"] = None
        except HTTPException as exc:
            item["error"] = exc.detail
        except Exception:
            item["error"] = "Scan failed. Check the source and retry."
        stamp = now()
        item.update(
            lastRun=stamp.isoformat(),
            nextRun=(stamp + timedelta(hours=item["intervalHours"])).isoformat(),
        )
        with db() as conn:
            conn.execute("BEGIN IMMEDIATE")
            active = conn.execute(
                "SELECT value FROM schedules WHERE id=?", (identifier,)
            ).fetchone()
            if not active or active[0] != row[0]:
                continue
            if not item["error"]:
                for job in item["jobs"]:
                    identity = job["id"]
                    raw = json.dumps(job, sort_keys=True)
                    digest = hashlib.sha256(raw.encode()).hexdigest()
                    old = conn.execute(
                        "SELECT digest FROM inbox WHERE watch=? AND identity=?",
                        (identifier, identity),
                    ).fetchone()
                    if not old or old[0] != digest:
                        conn.execute(
                            "INSERT OR REPLACE INTO inbox(watch,identity,digest,value) VALUES(?,?,?,?)",
                            (identifier, identity, digest, raw),
                        )
            conn.execute(
                "UPDATE schedules SET value=? WHERE id=?",
                (json.dumps(item), item["id"]),
            )


def worker(stop):
    while not stop.is_set():
        try:
            run_due()
        except Exception:
            logging.getLogger("uvicorn.error").error(
                "Scheduled scan failed. Retrying in 30 seconds."
            )
        stop.wait(30)


@asynccontextmanager
async def lifespan(app):
    ai.recover()
    stop = Event()
    thread = Thread(target=worker, args=(stop,), daemon=True)
    thread.start()
    try:
        yield
    finally:
        stop.set()
        thread.join(timeout=1)


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
api = APIRouter()


@app.middleware("http")
async def local_only(request: Request, call_next):
    host = request.headers.get("host", "").lower()
    callback = (
        request.method == "GET" and request.url.path == "/api/v1/connections/callback"
    )
    public_navigation = (
        request.method == "GET" and request.url.path in ("/", "/index.html")
        and request.headers.get("sec-fetch-mode") == "navigate"
        and request.headers.get("sec-fetch-dest") == "document"
    )
    if not re.fullmatch(r"(127\.0\.0\.1|localhost)(:\d{1,5})?", host) or (
        not callback and not public_navigation
        and (
            request.headers.get("origin", "http://" + host) != "http://" + host
            or request.headers.get("sec-fetch-site")
            not in (None, "same-origin", "none")
        )
    ):
        return JSONResponse({"detail": "Local same-origin access only."}, 403)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    if request.url.path in (
        "/",
        "/index.html",
        "/library.json",
    ) or request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(RequestValidationError)
async def invalid_input(request, exc):
    # FastAPI's default error includes the rejected input, potentially a credential.
    return JSONResponse(
        {"detail": "Invalid request. Check required fields, types and limits."}, 422
    )


@api.get("/health")
def health():
    return {"ok": True, "aiConfigured": ai.configured()}


@api.get("/capabilities")
def capabilities():
    return {
        "edition": "community",
        "protocol": 1,
        "aiConfigured": ai.configured(),
        "experimental": integrations.capabilities(),
        "extensions": [],
        "permissions": ["read_selected_job", "suggest_draft", "suggest_task"],
    }


@api.get("/inbox")
def inbox(after: int = 0):
    with db() as conn:
        rows = conn.execute(
            "SELECT seq,value FROM inbox WHERE seq>? ORDER BY seq LIMIT 50", (after,)
        ).fetchall()
    return {"items": [{"seq": n, "job": json.loads(raw)} for n, raw in rows]}


@contextmanager
def workspace(request: Request, revision_id: int = 1):
    # Keep the revision separate so existing databases retain their JSON and
    # clearing a workspace invalidates even tabs opened before its first save.
    with db() as conn:
        conn.execute("BEGIN IMMEDIATE")
        conn.execute(
            "CREATE TABLE IF NOT EXISTS workspace_revision(id INTEGER PRIMARY KEY, tag TEXT NOT NULL)"
        )
        row = conn.execute(
            "SELECT tag FROM workspace_revision WHERE id=?", (revision_id,)
        ).fetchone()
        tag = row[0] if row else f'"{uuid4().hex}"'
        if request.method != "GET":
            expected = request.headers.get("if-match")
            if expected is None:
                raise HTTPException(
                    428, "Read the workspace first and include its ETag in If-Match."
                )
            if expected != tag:
                raise HTTPException(
                    409,
                    "Workspace changed. Keep a copy of unsaved edits and reload before continuing.",
                )
            tag = f'"{uuid4().hex}"'
        if not row or request.method != "GET":
            conn.execute(
                "INSERT OR REPLACE INTO workspace_revision VALUES(?,?)", (revision_id, tag)
            )
        yield conn, {"ETag": tag}


@api.get("/workspaces")
def available_workspaces():
    with db() as conn:
        existing = conn.execute("SELECT 1 FROM workspace WHERE id=1").fetchone()
    return {"hasApplicant": existing is not None}


@api.get("/recruiting")
def recruiting_state(request: Request):
    with workspace(request, revision_id=2) as (conn, headers):
        conn.execute("CREATE TABLE IF NOT EXISTS recruiting(id INTEGER PRIMARY KEY, value TEXT NOT NULL)")
        row = conn.execute("SELECT value FROM recruiting WHERE id=1").fetchone()
    return JSONResponse(json.loads(row[0]) if row else RecruitingState(roles=[], contacts=[], leads=[]).model_dump(), headers=headers)


@api.put("/recruiting")
def save_recruiting(value: RecruitingState, request: Request):
    with workspace(request, revision_id=2) as (conn, headers):
        conn.execute("INSERT OR REPLACE INTO recruiting VALUES(1,?)", (value.model_dump_json(exclude_unset=True),))
    return JSONResponse({"ok": True}, headers=headers)


@api.get("/state")
def state(request: Request):
    with workspace(request) as (conn, headers):
        row = conn.execute("SELECT value FROM workspace WHERE id=1").fetchone()
    return JSONResponse(json.loads(row[0]) if row else {}, headers=headers)


@api.put("/state")
def save(value: dict, request: Request):
    with workspace(request) as (conn, headers):
        conn.execute(
            "INSERT OR REPLACE INTO workspace VALUES(1,?)", (json.dumps(value),)
        )
    return JSONResponse({"ok": True}, headers=headers)


@api.post("/restore")
def restore_workspace(value: dict, request: Request):
    with workspace(request) as (conn, headers):
        ai.ensure_clearable(conn)
        if any(
            b["status"] in ("queued", "running", "paused")
            for b in ai.rows(conn, "batch")
        ):
            raise HTTPException(
                423, "Finish or cancel pending AI batches before restoring."
            )
        snapshot = backup.restore(conn, value)
        with integrations.lock:
            integrations.approvals.clear()
    return JSONResponse({"ok": True, "snapshot": snapshot}, headers=headers)


@api.delete("/state")
def clear(request: Request):
    with workspace(request) as (conn, headers):
        ai.ensure_clearable(conn)
        integrations.clear_data()
        ai.clear_data(conn)
        conn.execute("DELETE FROM inbox")
        conn.execute("DELETE FROM workspace")
        conn.execute("DELETE FROM schedules")
    return JSONResponse({"ok": True}, headers=headers)


class Schedule(Scan):
    intervalHours: int = Field(default=24, ge=1, le=720)


@api.get("/schedules")
def schedules():
    return {"schedules": records()}


@api.post("/schedules")
def schedule(spec: Schedule):
    endpoint(spec)
    item = dict(
        **spec.model_dump(),
        id=uuid4().hex,
        nextRun=now().isoformat(),
        lastRun=None,
        error=None,
        jobs=[],
    )
    with db() as conn:
        conn.execute(
            "INSERT INTO schedules VALUES(?,?)", (item["id"], json.dumps(item))
        )
    return item


@api.delete("/schedules/{identifier}")
def remove(identifier: str):
    with db() as conn:
        conn.execute("DELETE FROM inbox WHERE watch=?", (identifier,))
        conn.execute("DELETE FROM schedules WHERE id=?", (identifier,))
    return {"ok": True}


@api.post("/schedules/{identifier}/{action}")
def change_watch(identifier: str, action: str):
    if action not in {"pause", "resume", "now"}:
        raise HTTPException(404, "Unknown action")
    with db() as conn:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute(
            "SELECT value FROM schedules WHERE id=?", (identifier,)
        ).fetchone()
        if not row:
            raise HTTPException(404, "Watch no longer exists")
        item = json.loads(row[0])
        item.update(paused=action == "pause", nextRun=now().isoformat())
        conn.execute(
            "UPDATE schedules SET value=? WHERE id=?", (json.dumps(item), identifier)
        )
    return {"ok": True}


api.include_router(ai.router)
api.post("/import")(read_file)
api.post("/export")(export_file)
api.post("/scan")(scan)
app.include_router(api, prefix="/api/v1")
app.include_router(integrations.router, prefix="/api/v1")
app.include_router(recruiter_channels, prefix="/api/v1")
app.include_router(recruiter_artifacts, prefix="/api/v1")
dist = Path(__file__).resolve().parents[1] / "dist"
app.mount("/", StaticFiles(directory=dist, html=True, check_dir=False))
