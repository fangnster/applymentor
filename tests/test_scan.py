import json

from server import core_scan as scan


def test_shared_page_preserves_identifiers_and_restrictions(monkeypatch):
    url = "https://example.invalid/jobs"
    rows = [
        {
            "@type": "JobPosting",
            "title": "Developer",
            "identifier": {"name": "Example", "value": n},
            "validThrough": "2001-01-01",
            "applicantLocationRequirements": {"name": "Europe"},
            "jobLocation": {
                "address": {"addressCountry": "Germany", "addressLocality": "Berlin"}
            },
        }
        for n in ("1", "2")
    ]
    monkeypatch.setattr(
        scan,
        "fetch",
        lambda _: (
            '<script type="application/ld+json">' + json.dumps(rows) + "</script>"
        ),
    )
    jobs = scan.scan(scan.Scan(source="url", query=url))["jobs"]
    assert [j["requisitionId"] for j in jobs] == ["1", "2"]
    assert all(
        j["closed"]
        and j["sourceUrl"] == url
        and "Europe" in j["location"]
        and "Germany" in j["location"]
        for j in jobs
    )


def test_same_page_same_title_without_ids_preserves_distinct_descriptions(monkeypatch):
    rows = [
        {"@type": "JobPosting", "title": "Developer", "description": team}
        for team in ("A", "B")
    ]
    monkeypatch.setattr(
        scan,
        "fetch",
        lambda _: (
            '<script type="application/ld+json">' + json.dumps(rows) + "</script>"
        ),
    )
    jobs = scan.scan(scan.Scan(source="url", query="https://example.invalid/jobs"))[
        "jobs"
    ]
    assert [j["jd"] for j in jobs] == ["A", "B"]


def test_board_urls_are_bound_to_selected_provider():
    import pytest
    from fastapi import HTTPException

    for source, url, expected in [
        (
            "greenhouse",
            "https://job-boards.greenhouse.io/example/jobs/12",
            "/boards/example/jobs",
        ),
        (
            "greenhouse",
            "https://boards.greenhouse.io/embed/job_board?for=example",
            "/boards/example/jobs",
        ),
        ("lever", "https://jobs.lever.co/example/12", "/postings/example"),
        ("ashby", "https://jobs.ashbyhq.com/example", "/job-board/example"),
    ]:
        assert expected in scan.endpoint(scan.Scan(source=source, query=url))
    with pytest.raises(HTTPException):
        scan.endpoint(
            scan.Scan(source="greenhouse", query="https://example.invalid/private-path")
        )


def test_remote_metadata_is_searchable():
    for source, row in [
        ("lever", {"workplaceType": "remote", "categories": {"location": "Canada"}}),
        ("ashby", {"isRemote": True, "location": "Canada"}),
    ]:
        raw = json.dumps([row] if source == "lever" else {"jobs": [row]})
        location = next(scan.board_jobs(source, "example", raw))[2].lower()
        assert "remote" in location and "canada" in location


def test_descriptions_preserve_sections_and_inline_text():
    content = "&lt;h2&gt;Required&lt;/h2&gt;&lt;p&gt;Build &lt;b&gt;React&lt;/b&gt; apps.&lt;/p&gt;&lt;h3&gt;Preferred&lt;/h3&gt;&lt;li&gt;Go&lt;/li&gt;"
    row = {
        "content": content,
        "application_deadline": "2000-02-01",
        "offices": [{"name": "Berlin"}],
    }
    job = next(scan.board_jobs("greenhouse", "demo", json.dumps({"jobs": [row]})))
    assert job[2:4] == ("Berlin", "Required\nBuild React apps.\nPreferred\nGo")
    assert job[5]["closed"]
    assert (
        scan.plain("Required\nPython\nPreferred\nGo")
        == "Required\nPython\nPreferred\nGo"
    )


def test_lever_keeps_requirement_lists_and_additional_terms():
    row = {
        "descriptionPlain": "Intro",
        "lists": [
            {"text": "Requirements", "content": "<li>Python</li><li>SQL</li>"},
            {"text": "Nice to have", "content": "Go"},
        ],
        "additional": "<p>No visa sponsorship</p>",
    }
    job = next(scan.board_jobs("lever", "demo", json.dumps([row])))
    assert (
        job[3]
        == "Intro\nRequirements\nPython\nSQL\nNice to have\nGo\nNo visa sponsorship"
    )


def test_ashby_includes_secondary_address_and_skips_unlisted():
    row = {
        "location": "Remote",
        "secondaryLocations": [
            {
                "location": "Berlin",
                "address": {"postalAddress": {"addressCountry": "Germany"}},
            }
        ],
        "descriptionHtml": "<h3>Requirements</h3><p>Rust</p>",
        "descriptionPlain": "Requirements Rust",
    }
    jobs = list(
        scan.board_jobs(
            "ashby", "demo", json.dumps({"jobs": [row, dict(row, isListed=False)]})
        )
    )
    assert len(jobs) == 1
    assert jobs[0][2:4] == ("Remote, Berlin, Germany", "Requirements\nRust")


def test_arbeitnow_fixed_origin_and_stable_identity(monkeypatch):
    import pytest
    from fastapi import HTTPException

    row = {
        "slug": "abc",
        "company_name": "Demo",
        "title": "Developer",
        "description": "<p>SQL</p>",
        "location": "Germany",
        "remote": True,
        "url": "https://www.arbeitnow.com/jobs/abc",
    }

    def fetch(url, *, fixed_board):
        assert fixed_board and url == "https://www.arbeitnow.com/api/job-board-api"
        return json.dumps(
            {
                "data": [
                    row,
                    dict(row, slug="bad", url="https://arbeitnow.com.example.org/abc"),
                ],
                "links": {"next": "https://example.org"},
            }
        )

    monkeypatch.setattr(scan, "fetch", fetch)
    spec = scan.Scan(source="arbeitnow", query="latest")
    (job,) = scan.scan(spec)["jobs"]
    assert job["company"] == "Demo" and job["location"] == "Germany, Remote"
    assert (
        job["platform"] == "arbeitnow"
        and job["requisitionId"] == "abc"
        and job["url"] == row["url"]
    )
    row["description"] = "Updated"
    assert scan.scan(spec)["jobs"][0]["id"] == job["id"]
    with pytest.raises(HTTPException):
        scan.endpoint(scan.Scan(source="arbeitnow", query="https://example.org"))


def test_cap_reports_only_actual_overflow(monkeypatch):
    rows = [
        {"id": i, "text": "Designer", "hostedUrl": f"https://example.org/{i}"}
        for i in range(1, 501)
    ]
    monkeypatch.setattr(scan, "fetch", lambda *a, **kw: json.dumps(rows))
    spec = scan.Scan(source="lever", query="demo")
    assert not scan.scan(spec)["truncated"]
    rows.append(dict(rows[0], id=501))
    result = scan.scan(spec)
    assert result["truncated"] and len(result["jobs"]) == 500


def test_structured_fields_and_legacy_provider_id(monkeypatch):
    import hashlib

    assert (
        scan.structured_description(
            {"description": "Team", "qualifications": ["Rust", "SQL"]}
        )
        == "Team\nQualifications\nRust\nSQL"
    )
    row = {"id": 123, "title": "Designer", "absolute_url": "https://example.org/job"}
    monkeypatch.setattr(scan, "fetch", lambda *a, **kw: json.dumps({"jobs": [row]}))
    (job,) = scan.scan(scan.Scan(source="greenhouse", query="demo"))["jobs"]
    assert job["platform"] == "greenhouse"
    assert job["id"] == hashlib.sha256(b'["greenhouse", "123"]').hexdigest()[:24]


def test_v2ex_fixed_feed_untrusted_text_and_topic_identity(monkeypatch):
    import pytest
    from fastapi import HTTPException
    spec = scan.Scan(source="v2ex", query="latest")
    def read(url, *, fixed_board):
        assert fixed_board and url == "https://www.v2ex.com/feed/jobs.xml"
        return """<feed xmlns="http://www.w3.org/2005/Atom">
          <entry><title>[深圳] Go 后端</title><link href="https://www.v2ex.com/t/123#reply9"/>
          <published>2026-12-01T11:00:00Z</published>
          <content type="html">&lt;p&gt;Go / Redis&lt;/p&gt;</content></entry>
          <entry><title>Bad</title><link href="https://www.v2ex.com.invalid/t/124"/></entry>
          <entry><title>Bad</title><link href="https://www.v2ex.com/go/jobs"/></entry>
          </feed>"""
    monkeypatch.setattr(scan,"fetch",read)
    jobs=scan.scan(spec)["jobs"]
    assert len(jobs)==1
    j=jobs[0]
    assert j["url"]=="https://www.v2ex.com/t/123" and j["location"]=="深圳"
    assert "Redis" in j["jd"] and j["requisitionId"]=="123"
    with pytest.raises(HTTPException):
        scan.endpoint(scan.Scan(source="v2ex",query="https://example.org"))
    monkeypatch.setattr(scan,"fetch",lambda *a,**k:'<!DOCTYPE feed [<!ENTITY x "bad">]><feed/>')
    with pytest.raises(HTTPException):
        scan.scan(spec)
