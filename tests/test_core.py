import json

import pytest
from fastapi.testclient import TestClient

from server import core_scan, main


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("APPLYTRELLIS_HOME", str(tmp_path))
    monkeypatch.delenv("APPLYTRELLIS_AI_MODEL", raising=False)
    return TestClient(main.app, base_url="http://127.0.0.1:8765")


def test_state(client):
    assert client.get("/api/v1/health").is_success
    path = "/api/v1/state"
    assert client.get(path).json() == {}
    value = {"nested": ["你好", 2]}
    initial = client.get(path).headers["etag"]
    written = client.put(path, json=value, headers={"If-Match": initial})
    assert written.is_success
    updated = written.headers["etag"]
    assert updated != initial
    assert client.get(path).json() == value
    assert client.delete(path, headers={"If-Match": initial}).status_code == 409
    assert client.get(path).json() == value
    removed = client.delete(path, headers={"If-Match": updated})
    assert removed.is_success
    assert removed.headers["etag"] not in (initial, updated)
    assert client.get(path).json() == {}
    for stale in (initial, updated, "*"):
        assert (
            client.put(path, json=value, headers={"If-Match": stale}).status_code == 409
        )
    assert client.put(path, json=value).status_code == 428
    assert client.delete(path).status_code == 428
    assert client.get(path).headers["etag"] == removed.headers["etag"]


def test_origin(client):
    for headers in [
        {"origin": "https://evil.invalid"},
        {"host": "evil.invalid"},
        {"sec-fetch-site": "cross-site"},
    ]:
        assert client.get("/api/v1/state", headers=headers).status_code == 403
    assert client.post("/api/v1/ask", json={"prompt": "hello"}).status_code == 503


@pytest.mark.parametrize("fmt", ["pdf", "docx"])
def test_roundtrip(client, fmt):
    value = "Hello 中文\nExperience <design> & research"
    result = client.post("/api/v1/export", json={"text": value, "format": fmt})
    assert result.is_success
    imported = client.post(
        "/api/v1/import", files={"file": ("cv." + fmt, result.content)}
    )
    assert "Hello 中文" in imported.json()["text"]


def test_private(client):
    for url in [
        "https://127.0.0.1/",
        "http://localhost",
        "file:///etc/passwd",
        "https://[::1]/",
    ]:
        assert (
            client.post(
                "/api/v1/scan", json={"source": "url", "query": url}
            ).status_code
            == 400
        )


@pytest.mark.parametrize(
    "source,data",
    [
        (
            "greenhouse",
            {
                "jobs": [
                    {
                        "title": "Designer",
                        "absolute_url": "https://example.org/job",
                        "content": "&lt;p&gt;Design&lt;/p&gt;",
                    }
                ]
            },
        ),
        (
            "lever",
            [
                {
                    "text": "Designer",
                    "hostedUrl": "https://example.org/job",
                    "descriptionPlain": "Design",
                }
            ],
        ),
        (
            "ashby",
            {
                "jobs": [
                    {
                        "title": "Designer",
                        "jobUrl": "https://example.org/job",
                        "descriptionPlain": "Design",
                    }
                ]
            },
        ),
    ],
)
def test_schedule(client, monkeypatch, source, data):
    monkeypatch.setattr(core_scan, "fetch", lambda url, **kwargs: json.dumps(data))
    path = "/api/v1/schedules"
    item = client.post(path, json={"source": source, "query": "demo"}).json()
    main.run_due()
    record = client.get(path).json()["schedules"][0]
    assert record["jobs"][0]["jd"] == "Design"
    assert record["lastRun"] and not record["error"]
    assert client.delete(path + "/" + item["id"]).is_success
    assert client.get(path).json()["schedules"] == []


def test_ai_explicit_prompt_only(client, monkeypatch):
    monkeypatch.setenv("APPLYTRELLIS_AI_BASE_URL", "http://localhost:11434/v1")
    monkeypatch.setenv("APPLYTRELLIS_AI_MODEL", "demo")
    monkeypatch.setenv("APPLYTRELLIS_AI_KEY", "dummy")
    tag = client.get("/api/v1/state").headers["etag"]
    assert client.put(
        "/api/v1/state", json={"unrelated": "private"}, headers={"If-Match": tag}
    ).is_success

    def reply(url, **kwargs):
        assert url == "http://localhost:11434/v1/chat/completions"
        assert kwargs["headers"]["Authorization"] == "Bearer dummy"
        assert kwargs["json"] == {
            "model": "demo",
            "max_tokens": 2048,
            "messages": [{"role": "user", "content": "sample"}],
        }
        return main.ai.httpx.Response(
            200,
            request=main.ai.httpx.Request("POST", url),
            json={"choices": [{"message": {"content": "answer"}}]},
        )

    monkeypatch.setattr(main.ai.httpx, "post", reply)
    assert (
        client.post("/api/v1/ask", json={"prompt": "sample"}).json()["text"] == "answer"
    )


def test_structured_page(client, monkeypatch):
    monkeypatch.setattr(
        core_scan,
        "fetch",
        lambda _: (
            """<script type="application/ld+json">
    {"@graph":[{"@type":"JobPosting","title":"Analyst","url":"/job",
    "description":"<p>Analyze</p>","hiringOrganization":{"name":"Example"}}]}</script>"""
        ),
    )
    result = client.post(
        "/api/v1/scan", json={"source": "url", "query": "https://example.org/careers"}
    )
    row = result.json()["jobs"][0]
    assert (row["company"], row["jd"], row["url"]) == (
        "Example",
        "Analyze",
        "https://example.org/job",
    )


def test_redirect_rechecks_destination(client, monkeypatch):
    from contextlib import nullcontext
    from types import SimpleNamespace

    calls = []

    def pool(ip, **kwargs):
        calls.append((ip, kwargs["server_hostname"]))
        response = SimpleNamespace(
            status=302, headers={"Location": "https://127.0.0.1/private"}
        )
        return nullcontext(
            SimpleNamespace(urlopen=lambda *a, **kw: nullcontext(response))
        )

    monkeypatch.setattr(core_scan.urllib3, "HTTPSConnectionPool", pool)
    monkeypatch.setattr(
        core_scan.socket,
        "getaddrinfo",
        lambda host, *a, **kw: [
            (0, 0, 0, "", ("1.1.1.1" if host == "example.org" else host, 443))
        ],
    )
    result = client.post(
        "/api/v1/scan", json={"source": "url", "query": "https://example.org/"}
    )
    assert result.status_code == 400
    assert calls == [("1.1.1.1", "example.org")]


def test_invalid_and_text_files(client):
    path = "/api/v1/import"
    assert (
        client.post(path, files={"file": ("bad.docx", b"invalid")}).status_code == 422
    )
    assert client.post(path, files={"file": ("a.md", b"# Notes")}).json() == {
        "text": "# Notes"
    }


def test_fixed_provider_uses_verified_tls_without_redirects(monkeypatch):
    from contextlib import nullcontext
    from types import SimpleNamespace

    def pool(host, **kwargs):
        assert host == "boards-api.greenhouse.io"
        assert kwargs["cert_reqs"] == "CERT_REQUIRED"

        def get(method, path, **options):
            assert not options["redirect"]
            return nullcontext(
                SimpleNamespace(status=302, headers={"Location": "https://localhost/"})
            )

        return nullcontext(SimpleNamespace(urlopen=get))

    monkeypatch.setattr(core_scan.urllib3, "HTTPSConnectionPool", pool)
    with pytest.raises(main.HTTPException) as exc:
        core_scan.fetch(
            "https://boards-api.greenhouse.io/v1/boards/demo/jobs?content=true",
            fixed_board=True,
        )
    assert exc.value.status_code == 502


def test_concurrent_writes_have_one_winner(client):
    from concurrent.futures import ThreadPoolExecutor

    path = "/api/v1/state"
    headers = {"If-Match": client.get(path).headers["etag"]}

    def write(n):
        return client.put(path, json={"n": n}, headers=headers).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(write, range(2)))
    assert sorted(results) == [200, 409]
    assert client.get(path).json() == {"n": results.index(200)}


def test_clear_during_scan_cancels_queued_work(client, monkeypatch):
    calls = []
    for slug in ("first", "second"):
        assert client.post(
            "/api/v1/schedules", json={"source": "lever", "query": slug}
        ).is_success

    def clear_while_scanning(spec):
        calls.append(spec.query)
        path = "/api/v1/state"
        tag = client.get(path).headers["etag"]
        assert client.delete(path, headers={"If-Match": tag}).is_success
        return {"jobs": []}

    monkeypatch.setattr(main, "scan", clear_while_scanning)
    main.run_due()
    assert calls == ["first"]
    assert client.get("/api/v1/schedules").json() == {"schedules": []}


def test_existing_workspace_keeps_data(client, tmp_path):
    import sqlite3
    from contextlib import closing

    with closing(sqlite3.connect(tmp_path / "workspace.sqlite3")) as conn, conn:
        conn.execute(
            "CREATE TABLE workspace(id INTEGER PRIMARY KEY, value TEXT NOT NULL)"
        )
        conn.execute(
            "INSERT INTO workspace VALUES(1,?)", (json.dumps({"existing": True}),)
        )
    response = client.get("/api/v1/state")
    assert response.json() == {"existing": True}
    assert response.headers["etag"] == client.get("/api/v1/state").headers["etag"]


def test_watch_controls_and_inbox(client, monkeypatch):
    base = "/api/v1/schedules"
    row = client.post(base, json={"source": "lever", "query": "sample"}).json()
    path = base + "/" + row["id"]
    monkeypatch.setattr(
        main, "scan", lambda _: {"jobs": [{"id": "demo", "title": "One"}]}
    )
    assert client.post(path + "/pause").is_success
    main.run_due()
    assert not client.get("/api/v1/inbox").json()["items"]
    assert client.post(path + "/resume").is_success
    main.run_due()
    inbox = client.get("/api/v1/inbox").json()["items"]
    assert len(inbox) == 1
    assert client.post(path + "/now").is_success
    main.run_due()
    assert len(client.get("/api/v1/inbox").json()["items"]) == 1
    client.delete(path)
    assert not client.get("/api/v1/inbox").json()["items"]


def test_capabilities_no_secrets(client):
    data = client.get("/api/v1/capabilities").json()
    assert data["edition"] == "community" and data["protocol"] == 1
    assert not any(data["experimental"].values())


def test_restore_precondition(client):
    path = "/api/v1/restore"
    assert client.post(path, json={"version": 1, "state": {}}).status_code == 428


def test_invalid_provider_never_echoes_input(client):
    result = client.post(
        "/api/v1/providers", json={"base": {"secret": "private-sentinel"}}
    )
    assert result.status_code == 422
    assert "private-sentinel" not in result.text


def test_resume_exports_keep_text_and_section_structure(client):
    from io import BytesIO
    from docx import Document
    from pypdf import PdfReader

    text = "Alex Example\nToronto\n\nTarget role · Engineer\n\nSelected work\n- Built a queue\n\n教育经历\n示例大学"

    def export(fmt):
        r = client.post(
            "/api/v1/export", json={"text": text, "format": fmt, "resume": True}
        )
        assert r.is_success
        return BytesIO(r.content)

    doc = Document(export("docx"))
    assert [p.text for p in doc.paragraphs if p.style.name == "Heading 1"] == [
        "Selected work",
        "教育经历",
    ]
    assert any(p.text == "- Built a queue" for p in doc.paragraphs)
    pdf = PdfReader(export("pdf"))
    assert len(pdf.pages) == 1
    for line in text.splitlines():
        assert line in pdf.pages[0].extract_text()


def test_chinese_pdf_embeds_readable_glyphs_on_every_page(client):
    from io import BytesIO
    from pypdf import PdfReader

    line = "负责订单对账，核对退款记录。Python 与 SQL"
    text = "林晓\n求职意向：数据分析师\n项目经历\n" + (line + "\n") * 90
    result = client.post(
        "/api/v1/export", json={"text": text, "format": "pdf", "resume": True}
    )
    pdf = PdfReader(BytesIO(result.content))
    assert len(pdf.pages) > 1
    for page in pdf.pages:
        assert line in page.extract_text()
        fonts = [f.get_object() for f in page["/Resources"]["/Font"].values()]
        assert all("STSong" not in f["/BaseFont"] for f in fonts)
        assert any(
            "/ToUnicode" in f
            and "/FontFile2" in f["/FontDescriptor"].get_object()
            and f["/FontDescriptor"]["/FontFile2"].get_data()
            for f in fonts
            if "/FontDescriptor" in f
        )


def test_missing_glyph_is_reported_instead_of_blank_export(client):
    result = client.post("/api/v1/export", json={"text": "姓名\u0378", "format": "pdf"})
    assert result.status_code == 422
    assert "U+0378" in result.text
