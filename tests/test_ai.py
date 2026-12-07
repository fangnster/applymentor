import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from server import ai

provider = {
    "name": "Local",
    "base": "http://localhost:8080/v1",
    "model": "example",
    "inputPrice": 1,
    "outputPrice": 2,
}
jobs = [
    {"id": str(i), "company": "Sample", "title": "Engineer", "jd": "Role"}
    for i in range(6)
]


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("APPLYTRELLIS_HOME", str(tmp_path))
    monkeypatch.delenv("APPLYTRELLIS_AI_BASE_URL", raising=False)
    app = FastAPI()
    app.include_router(ai.router)
    with ai.transaction() as c:
        c.execute("INSERT INTO workspace VALUES(1,?)", (ai.json.dumps({"jobs": jobs}),))
    monkeypatch.setattr(ai, "launch", lambda: None)
    monkeypatch.setattr(
        ai.httpx, "post", lambda *a, **kw: pytest.fail("Unexpected network")
    )
    return TestClient(app)


def reply(url, **kw):
    assert kw["follow_redirects"] is False and kw["json"]["max_tokens"] == 2048
    return httpx.Response(
        200,
        request=httpx.Request("POST", url),
        json={
            "choices": [{"message": {"content": "Draft"}}],
            "usage": {"prompt_tokens": 100, "completion_tokens": 50},
        },
    )


def test_keys(client, tmp_path, monkeypatch):
    for base in [
        "http://example.org",
        "https://user@example.org",
        "https://example.org/?key=x",
        "http://example.org\\@localhost",
        "https://example.org/#x",
    ]:
        assert client.post("/providers", json={**provider, "base": base}).is_error
    token = "temporary-example-value"
    p = client.post("/providers", json=dict(**provider, key=token)).json()
    assert token not in client.get("/providers").text
    assert token.encode() not in (tmp_path / "workspace.sqlite3").read_bytes()

    def models(url, **kw):
        assert kw["headers"]["Authorization"] == "Bearer " + token
        return httpx.Response(
            302,
            request=httpx.Request("GET", url),
            headers={"Location": "https://example.org"},
        )

    monkeypatch.setattr(ai.httpx, "get", models)
    assert client.post("/providers/models", json={"id": p["id"]}).status_code == 502
    assert (
        client.post(
            "/providers",
            json={**provider, "id": p["id"], "base": "https://example.org"},
        ).json()["storage"]
        == "none"
    )


def test_reservation(client, monkeypatch):
    client.post("/providers", json=provider)
    client.put("/budgets", json={"daily": 0.005})

    def nested(*a, **kw):
        assert client.post("/ask", json={"prompt": "second"}).status_code == 429
        return reply(*a, **kw)

    monkeypatch.setattr(ai.httpx, "post", nested)
    assert client.post("/ask", json={"prompt": "first"}).json() == {"text": "Draft"}
    assert client.get("/usage").json()["day"]["cost"] == 0.0002


def test_batch(client, monkeypatch):
    client.post("/providers", json=provider)
    spec = {"jobs": ["0", "1"], "instruction": "Review"}
    preview = lambda: client.post("/batches/preview", json=spec).json()
    assert client.post(
        "/batches/preview", json=dict(spec, jobs=list("012345"))
    ).is_error
    client.put("/budgets", json={"monthly": 1})
    body = dict(**spec, review=preview()["review"])
    batch = client.post("/batches", json=body).json()
    assert client.post("/batches", json=body).is_error
    path = "/batches/" + batch["id"]
    client.post(path + "/pause")
    ai.drain()
    client.post(path + "/resume")
    monkeypatch.setattr(ai.httpx, "post", reply)
    ai.drain()
    assert [x["result"] for x in client.get("/tasks").json()] == ["Draft", "Draft"]
    assert client.post(path + "/resume").is_error
    with ai.transaction() as c:
        c.execute("UPDATE workspace SET value='{}'")
    assert client.post("/batches", json=body).is_error


def approved(client, ids=("0", "1")):
    spec = {"jobs": list(ids), "instruction": "Assess"}
    review = client.post("/batches/preview", json=spec).json()
    assert "resume" not in review["items"][0]["prompt"]
    return dict(spec, review=review["review"])


def test_recovery_retains_reservation_and_never_replays(client, monkeypatch):
    client.post("/providers", json=provider)
    client.put("/budgets", json={"monthly": 1})
    batch = client.post("/batches", json=approved(client)).json()
    with ai.transaction() as c:
        ai.claim(c)
    with pytest.raises(ai.HTTPException), ai.transaction() as c:
        ai.clear_data(c)
    ai.recover()
    assert client.get("/batches").json()[0]["status"] == "paused"
    ai.drain()
    assert client.get("/usage").json()["day"]["estimated"] == 1
    record = client.get("/usage").json()["records"][0]
    assert client.post(
        "/usage/" + record["id"] + "/reconcile", json={"input": 100, "output": 10}
    ).is_success
    monkeypatch.setattr(ai.httpx, "post", reply)
    assert client.post("/batches/" + batch["id"] + "/resume").is_success
    ai.drain()
    assert [t["status"] for t in client.get("/tasks").json()] == [
        "interrupted",
        "completed",
    ]
    assert client.get("/usage").json()["day"]["calls"] == 2


def test_cancel_during_request(client, monkeypatch):
    client.post("/providers", json=provider)
    client.put("/budgets", json={"monthly": 1})
    batch = client.post("/batches", json=approved(client)).json()

    def cancel(*a, **kw):
        assert client.post("/batches/" + batch["id"] + "/cancel").is_success
        return reply(*a, **kw)

    monkeypatch.setattr(ai.httpx, "post", cancel)
    ai.drain()
    assert [t["status"] for t in client.get("/tasks").json()] == [
        "completed",
        "cancelled",
    ]
    assert client.get("/batches").json()[0]["status"] == "cancelled"


def test_stale_preview_and_pending_jobs(client, monkeypatch):
    client.post("/providers", json=provider)
    body = approved(client)
    assert client.post("/batches", json=body).is_error
    client.put("/budgets", json={"daily": 1})
    unsubmitted = approved(client)
    assert client.post("/batches", json=approved(client)).is_success

    def change(*a, **kw):
        with ai.transaction() as c:
            c.execute("UPDATE workspace SET value='{}'")
        return reply(*a, **kw)

    monkeypatch.setattr(ai.httpx, "post", change)
    ai.drain()
    assert client.post("/batches", json=unsubmitted).is_error
    first, second = client.get("/tasks").json()
    assert first["stale"] and first["result"] == "Draft"
    assert second["status"] == "stale"


def test_unknown_price_and_incomplete_usage(client, monkeypatch):
    client.post("/providers", json={**provider, "inputPrice": None})

    def partial(url, **kw):
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={
                "choices": [{"message": {"content": "Draft"}}],
                "usage": {"prompt_tokens": 1},
            },
        )

    monkeypatch.setattr(ai.httpx, "post", partial)
    assert client.post("/providers/test", json={}).is_success
    day = client.get("/usage").json()["day"]
    assert day["estimated"] == day["unknown"] == 1 and day["output"] == 2048
    client.put("/budgets", json={"monthly": 1})
    client.post("/providers", json=provider)
    assert client.post("/ask", json={"prompt": "Check"}).status_code == 429


def test_native_vault_redaction_and_clear(client, monkeypatch, tmp_path, caplog):
    secrets = {}

    class Vault:
        def set_password(self, service, name, value):
            secrets[(service, name)] = value

        def get_password(self, service, name):
            return secrets.get((service, name))

        def delete_password(self, service, name):
            del secrets[(service, name)]

    monkeypatch.setattr(ai, "vault", Vault)
    token = "sample-credential-for-storage-test"
    assert (
        token
        not in client.post(
            "/providers", json=dict(**provider, key=token, maxOutput=-1)
        ).text
    )
    saved = client.post(
        "/providers", json=dict(**provider, key=token, storage="keyring")
    )
    assert saved.is_success and secrets and token not in saved.text

    def echo(url, **kw):
        assert kw["headers"]["Authorization"] == "Bearer " + token
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={"choices": [{"message": {"content": token}}]},
        )

    monkeypatch.setattr(ai.httpx, "post", echo)
    result = client.post("/providers/test", json={})
    assert result.status_code == 502 and token not in result.text + caplog.text
    assert token.encode() not in (tmp_path / "workspace.sqlite3").read_bytes()
    with ai.transaction() as c:
        ai.clear_data(c)
    assert not secrets and not ai.configured()
    assert not client.get("/usage").json()["records"]


def test_concurrent_requests_share_monthly_limit(client, monkeypatch):
    from concurrent.futures import ThreadPoolExecutor
    from threading import Event

    entered, release = Event(), Event()
    client.post("/providers", json=provider)
    client.put("/budgets", json={"monthly": 0.005})

    def slow(*a, **kw):
        entered.set()
        assert release.wait(10)
        return reply(*a, **kw)

    monkeypatch.setattr(ai.httpx, "post", slow)
    with ThreadPoolExecutor(max_workers=1) as pool:
        first = pool.submit(client.post, "/ask", json={"prompt": "first"})
        try:
            assert entered.wait(5)
            assert client.post("/ask", json={"prompt": "second"}).status_code == 429
        finally:
            release.set()
        assert first.result().is_success


def test_secret_in_endpoint_rejected(client):
    key = "example-secret-value"
    response = client.post(
        "/providers",
        json={**provider, "base": "https://example.org/" + key, "key": key},
    )
    assert response.is_error and key not in response.text
    assert key not in client.get("/providers").text


def test_token_only_and_reconcile(client, monkeypatch):
    client.post("/providers", json={**provider, "inputPrice": None})
    client.put("/budgets", json={"dailyTokens": 8000})

    def partial(url, **kw):
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={"choices": [{"message": {"content": "Draft"}}]},
        )

    monkeypatch.setattr(ai.httpx, "post", partial)
    batch = client.post("/batches", json=approved(client)).json()
    ai.drain()
    assert client.get("/batches").json()[0]["status"] == "paused"
    record = client.get("/usage").json()["records"][0]
    assert client.post(
        "/usage/" + record["id"] + "/reconcile", json={"input": 100, "output": 10}
    ).is_success
    monkeypatch.setattr(ai.httpx, "post", reply)
    client.post("/batches/" + batch["id"] + "/resume")
    ai.drain()
    assert client.get("/batches").json()[0]["status"] == "completed"
    client.put("/budgets", json={"dailyTokens": 2300})
    assert client.post("/ask", json={"prompt": "Check"}).status_code == 429


def test_changed_credentials_invalidate_approval(client):
    p = client.post("/providers", json=provider).json()
    client.put("/budgets", json={"daily": 1})
    body = approved(client)
    client.post(
        "/providers", json={**provider, "id": p["id"], "key": "replacement-value"}
    )
    assert client.post("/batches", json=body).status_code == 409
    assert (
        client.post(
            "/ask",
            json={"prompt": "Check", "providerId": p["id"], "revision": p["revision"]},
        ).status_code
        == 409
    )


def test_stale_provider_form(client):
    p = client.post("/providers", json=provider).json()
    target = {"id": p["id"], "revision": p["revision"]}
    assert client.post(
        "/providers", json={**provider, **target, "model": "changed"}
    ).is_success
    assert client.post("/providers", json={**provider, **target}).status_code == 409
    assert client.post("/providers/test", json=target).status_code == 409
