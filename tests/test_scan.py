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
