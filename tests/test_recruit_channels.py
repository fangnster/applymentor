from urllib.parse import urlsplit, parse_qs

import pytest
from fastapi.testclient import TestClient
from server import main, recruit_channels as m


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("APPLYTRELLIS_HOME", str(tmp_path))
    monkeypatch.setenv("APPLYTRELLIS_TOKEN_STORAGE", "file")
    monkeypatch.setattr(m, "sessions", {})
    return TestClient(main.app, base_url="http://127.0.0.1:18766")


def test_public_sources_read_only_and_top_level(client, monkeypatch):
    def response(url, **kwargs):
        if url.endswith("cv.json"):
            return {
                "items": [
                    {
                        "author": {"name": "River"},
                        "url": "https://www.v2ex.com/t/100",
                        "title": "寻找后端机会",
                        "content_html": "<p>邮箱：river@example.org</p>",
                        "date_published": "2026-12-01T00:00:00Z",
                    }
                ]
            }
        if url.endswith("search_by_date"):
            return {
                "hits": [
                    {
                        "title": "Ask HN: Who wants to be hired? (December 2026)",
                        "objectID": "41",
                    },
                    {"title": "Who is hiring?", "objectID": "42"},
                ]
            }
        assert kwargs["params"]["tags"] == "comment,(story_41)"
        return {
            "hits": [
                {
                    "parent_id": 41,
                    "objectID": "101",
                    "author": "River",
                    "comment_text": "Email: river@example.org",
                    "created_at": "2026-11-12T00:00:00Z",
                },
                {
                    "parent_id": 101,
                    "objectID": "102",
                    "author": "replier",
                    "comment_text": "me too",
                },
            ]
        }

    monkeypatch.setattr(m, "upstream", response)
    api = "/api/v1/recruit-tools/search"
    for channel, query in [("hn", "python"), ("v2ex", "后端")]:
        rows = client.post(api, json={"source": channel, "query": query}).json()
        assert (
            len(rows) == 1
            and rows[0]["channel"] == "river@example.org"
            and rows[0]["date"]
        )
    assert client.get("/api/v1/recruiting").json()["contacts"] == []


def test_search_key_scope_indexes_and_disconnect(client, monkeypatch):
    path = "/api/v1/recruit-tools"
    q = {"query": "inference", "source": "linkedin"}
    assert client.post(path + "/search", json=q).status_code == 409
    connected = client.post(
        path + "/channels/brave", json={"secret": "test-session-only"}
    )
    assert connected.json()["brave"] and "test-session-only" not in connected.text

    def response(url, params, headers):
        assert params["q"] == "site:linkedin.com/in/ inference"
        assert headers["X-Subscription-Token"] == "test-session-only"
        return {
            "web": {
                "results": [
                    {
                        "url": "https://www.linkedin.com/in/sample",
                        "title": "River",
                        "description": "<b>Engineer</b>",
                    },
                    {"url": "https://linkedin.com.example.org/in/fake"},
                ]
            }
        }

    monkeypatch.setattr(m, "upstream", response)
    rows = client.post(path + "/search", json=q).json()
    assert (
        len(rows) == 1
        and rows[0]["excerpt"] == "Engineer"
        and rows[0]["channel"] == rows[0]["source"]
    )
    client.delete(path + "/channels/brave")
    assert client.post(path + "/search", json=q).status_code == 409


def test_gmail_separate_read_only_identity(client, monkeypatch):
    path = "/api/v1/recruit-tools"
    monkeypatch.setenv("APPLYTRELLIS_GOOGLE_CLIENT_ID", "test")
    monkeypatch.setenv("APPLYTRELLIS_GOOGLE_CLIENT_SECRET", "test")
    m.oauth.write("gmail", {"marker": "applicant"})
    assert not client.get(path + "/channels").json()["gmail"]
    params = parse_qs(
        urlsplit(client.post(path + "/channels/gmail/authorize").json()["url"]).query
    )
    assert params["scope"] == ["https://www.googleapis.com/auth/gmail.readonly"]
    assert params["redirect_uri"] == [
        "http://127.0.0.1:18766/api/v1/connections/callback"
    ]
    m.oauth.write("recruitmail", {"marker": "recruiter"})

    def fetch(service, method, url, data):
        assert service == "recruitmail" and method == "GET"
        if url.startswith("messages?"):
            return {"messages": [{"id": "abc"}]}
        assert "format=metadata" in url
        return {
            "payload": {
                "headers": [
                    {"name": "From", "value": "River <river@example.org>"},
                    {"name": "Subject", "value": "Platform role"},
                ]
            }
        }

    monkeypatch.setattr(m.oauth, "google", fetch)
    assert (
        client.post(
            path + "/search", json={"source": "gmail", "query": "subject:Platform"}
        ).json()[0]["channel"]
        == "river@example.org"
    )
    client.delete(path + "/channels/gmail")
    assert m.oauth.read("gmail") == {"marker": "applicant"} and not m.oauth.read(
        "recruitmail"
    )


def test_business_channels_read_authorized_contacts_and_templates(client, monkeypatch):
    def response(url, **kw):
        if url.endswith("gettoken"):
            return {"access_token": "access"}
        if url.endswith("get_by_user"):
            assert kw["body"]["userid_list"] == ["authorized-staff"]
            return {
                "external_contact_list": [
                    {
                        "external_contact": {
                            "name": "River",
                            "external_userid": "ext",
                            "position": "平台工程师",
                        },
                        "follow_info": {"description": "推理平台"},
                    }
                ]
            }
        assert url.endswith("/123/message_templates")
        assert kw["headers"]["Authorization"] == "Bearer demo"
        return {
            "data": [
                {
                    "status": "APPROVED",
                    "name": "hello",
                    "language": "zh_CN",
                    "components": [{"type": "BODY", "text": "Hello"}],
                },
                {"status": "REJECTED", "name": "hidden", "components": []},
            ]
        }

    monkeypatch.setattr(m, "upstream", response)
    path = "/api/v1/recruit-tools"
    assert client.post(
        path + "/channels/wecom",
        json={"account": "corp", "member": "authorized-staff", "secret": "demo"},
    ).json()["wecom"]
    assert (
        client.post(path + "/search", json={"source": "wecom", "query": "推理"}).json()[
            0
        ]["name"]
        == "River"
    )
    assert client.post(
        path + "/channels/whatsapp", json={"account": "123", "secret": "demo"}
    ).json()["whatsapp"]
    assert client.get(path + "/whatsapp/templates").json() == [
        {"name": "hello", "language": "zh_CN", "text": "Hello"}
    ]


def test_paper_search_preserves_both_authors_and_query_scope(client, monkeypatch):
    from server import recruit_artifacts as a
    import httpx
    def fetch(url, *, params, timeout):
        assert url == "https://export.arxiv.org/api/query"
        assert 'au:"River Chen"' in params["search_query"]
        return httpx.Response(200, request=httpx.Request("GET",url), text="""<feed xmlns="http://www.w3.org/2005/Atom"><entry>
        <id>http://arxiv.org/abs/1234.12345v2</id><title>Runtime inference</title>
        <author><name>River Chen</name></author><author><name>Tao Lee</name></author>
        <summary>Work on runtime performance.</summary><published>2024-02-11T10:00:00Z</published></entry></feed>""")
    monkeypatch.setattr(a.httpx,"get",fetch)
    rows = client.post("/api/v1/recruit-tools/artifacts",json={"kind":"paper","keywords":"runtime","author":"River Chen"}).json()
    assert rows[0]["authors"] == ["River Chen","Tao Lee"]
    assert rows[0]["source"]=="https://arxiv.org/abs/1234.12345"
    assert client.get("/api/v1/recruiting").json()["leads"] == []


def test_public_app_navigation_keeps_workspace_private(client):
    headers = {"sec-fetch-site":"cross-site","sec-fetch-mode":"navigate","sec-fetch-dest":"document"}
    assert client.get("/",headers=headers).status_code != 403
    assert client.get("/api/v1/recruiting",headers=headers).status_code == 403
    assert client.get("/",headers={**headers,"sec-fetch-dest":"iframe"}).status_code == 403

def test_pr_search_keeps_substantive_evidence_without_template_noise(client, monkeypatch):
    from server import recruit_artifacts as a

    monkeypatch.setattr(a, "upstream", lambda *args, **kwargs: {"items": [{
        "number": 21, "title": "Tune attention", "user": {"type": "User", "login": "river"},
        "body": "<!-- template -->\nMI300X at TP4.\n<img src='x'>\n```sh\nexport TEST=1\n```",
        "pull_request": {"merged_at": "2026-01-01T12:00:00Z"},
    }]})
    rows = client.post("/api/v1/recruit-tools/artifacts", json={
        "kind": "pr", "keywords": "attention", "repository": "example/runtime",
    }).json()
    assert rows[0]["excerpt"] == "MI300X at TP4."
    assert rows[0]["date"] == "2026-01-01"

def test_public_github_quota_error_is_distinct_from_connection_failure(client, monkeypatch):
    import httpx
    from server import recruit_channels as channels

    monkeypatch.setattr(channels.httpx, "request", lambda *args, **kwargs: httpx.Response(
        403, headers={"x-ratelimit-remaining": "0"}, request=httpx.Request("GET", args[1]),
    ))
    response = client.get("/api/v1/recruit-tools/github-profile/example")
    assert response.status_code == 429
    assert "GitHub" in response.json()["detail"]


def test_contribution_review_is_per_assignment_and_validated():
    from pydantic import ValidationError
    from server.recruiting import Lead

    old = dict(role="qa", contact="user", stage="shortlist", draft="", note="")
    assert Lead(**old).reviews == []
    check = dict(source="https://github.com/example/qa/pull/1",
                 login="author", account="472", title="training", sha="b"*40,
                 files="src/engine.py", signals="mixed", checked="2026-05-02",
                 outcome="pending", notes="Confirm the baseline")
    assert Lead(**old, reviews=[check]).reviews[0].notes == check["notes"]
    for overrides in ({"source": "https://example.org/a/b/pull/1"},
                      {"sha": "invalid"}, {"source": "https://github.com/a/../pull/1"}):
        with pytest.raises(ValidationError):
            Lead(**old, reviews=[{**check, **overrides}])
    with pytest.raises(ValidationError):
        Lead(**old, reviews=[check, check])
