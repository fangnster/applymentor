import json
from pathlib import Path

import pytest
from fastapi import HTTPException

from server import backup, main


def state():
    return {
        "profile": {
            "name": "",
            "email": "",
            "location": "",
            "resume": "",
            "tracks": "",
            "visa": "unknown",
            "confirmed": False,
        },
        "jobs": [
            {"id": "a", "company": "A", "title": "T", "jd": "", "status": "Saved"}
        ],
        "evidence": [],
        "tasks": [],
        "portals": [],
        "companies": [],
    }


@pytest.mark.parametrize(
    "bad",
    [
        {"activeDraft": []},
        {"activeDraft": "__proto__"},
        {"history": [None]},
        {"submittedDocuments": [{}]},
        {"when": "2031-02-29T10:00Z"},
        {"verified": 1},
    ],
)
def test_invalid_restore_keeps_old_workspace(tmp_path, monkeypatch, bad):
    monkeypatch.setenv("APPLYTRELLIS_HOME", str(tmp_path))
    incoming = state()
    incoming["jobs"][0].update(bad)
    with main.db() as conn:
        conn.execute("INSERT INTO workspace VALUES(1,'{}')")
        with pytest.raises(HTTPException) as error:
            backup.restore(conn, {"version": 1, "state": incoming})
        assert error.value.status_code == 422
        assert conn.execute("SELECT value FROM workspace").fetchone()[0] == "{}"


def test_private_snapshot_before_restore(tmp_path, monkeypatch):
    monkeypatch.setenv("APPLYTRELLIS_HOME", str(tmp_path))
    incoming = state()
    incoming["profile"]["name"] = "New"
    with main.db() as conn:
        conn.execute("INSERT INTO workspace VALUES(1,?)", (json.dumps(state()),))
        path = Path(backup.restore(conn, {"version": 1, "state": incoming}))
        assert path.is_relative_to(tmp_path) and path.stat().st_mode & 0o077 == 0
        assert json.loads(path.read_text()) == {"version": 1, "state": state()}
        assert (
            json.loads(conn.execute("SELECT value FROM workspace").fetchone()[0])
            == incoming
        )


def test_snapshot_failure_blocks_restore(tmp_path, monkeypatch):
    monkeypatch.setenv("APPLYTRELLIS_HOME", str(tmp_path))
    (tmp_path / "backups").write_text("blocked")
    with main.db() as conn:
        conn.execute("INSERT INTO workspace VALUES(1,?)", (json.dumps(state()),))
        incoming = state()
        incoming["jobs"] = []
        with pytest.raises(HTTPException) as error:
            backup.restore(conn, {"version": 1, "state": incoming})
        assert error.value.status_code == 500
        assert (
            json.loads(conn.execute("SELECT value FROM workspace").fetchone()[0])
            == state()
        )


def test_restore_revision_and_nested_round_trip(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient

    monkeypatch.setenv("APPLYTRELLIS_HOME", str(tmp_path))
    client = TestClient(main.app, base_url="http://127.0.0.1:8765")
    path = "/api/v1/state"
    tag = client.get(path).headers["etag"]
    first = client.put(path, json=state(), headers={"If-Match": tag})
    new = state()
    new["jobs"][0].update(
        interviews=[
            {
                "id": "round",
                "title": "Meet",
                "start": "2030-01-01T10:00Z",
                "end": "2030-01-01T11:00Z",
                "zone": "Asia/Shanghai",
            }
        ],
        activeDraft="Resume",
        drafts={"Resume": "Example"},
        submittedDocuments=[
            {
                "kind": "Resume",
                "text": "Example",
                "at": "2029-12-01T00:00Z",
                "requirements": [{"term": "SQL", "sources": ["Sample"]}],
            }
        ],
        submittedAttachments=[{"name": "example.pdf", "sha256": "0" * 64, "size": 10}],
        aiSuggestions=[
            {
                "id": "suggestion",
                "category": "review",
                "text": "Example",
                "at": "2029-12-01T00:00Z",
                "stale": True,
            }
        ],
    )

    def restore(tag):
        return client.post(
            "/api/v1/restore",
            json={"version": 1, "state": new},
            headers={"If-Match": tag},
        )

    assert restore(tag).status_code == 409
    assert not (tmp_path / "backups").exists()
    new["jobs"][0]["activeDraft"] = "bad"
    assert restore(first.headers["etag"]).status_code == 422
    assert client.get(path).headers["etag"] == first.headers["etag"]
    new["jobs"][0]["activeDraft"] = "Resume"
    response = restore(first.headers["etag"])
    assert response.is_success and response.headers["etag"] != first.headers["etag"]
    assert client.get(path).json() == new
    assert json.loads(Path(response.json()["snapshot"]).read_text())["state"] == state()


def test_recruiter_isolated_from_applicant_restore_clear_and_stale_tabs(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient

    monkeypatch.setenv("APPLYTRELLIS_HOME", str(tmp_path))
    client = TestClient(main.app, base_url="http://127.0.0.1:8765")
    applicant = "/api/v1/state"
    recruiter = "/api/v1/recruiting"
    tag = client.get(recruiter).headers["etag"]
    data = {"roles": [{"id": "r", "title": "Eng", "client": "A", "task": "cost"}],
            "contacts": [], "leads": []}
    saved = client.put(recruiter, json=data, headers={"If-Match": tag})
    assert saved.status_code == 200
    assert client.put(recruiter, json=data, headers={"If-Match": tag}).status_code == 409
    current = {"If-Match": saved.headers["etag"]}
    assert client.put(recruiter, json=state(), headers=current).status_code == 422
    before = client.get(applicant)
    restored = client.post("/api/v1/restore", json={"version": 1, "state": state()},
                           headers={"If-Match": before.headers["etag"]})
    assert restored.status_code == 200
    assert client.get("/api/v1/workspaces").json()["hasApplicant"]
    assert client.delete(applicant, headers={"If-Match": restored.headers["etag"]}).status_code == 200
    after = client.get(recruiter)
    assert after.json() == data
    assert after.headers["etag"] == saved.headers["etag"]
