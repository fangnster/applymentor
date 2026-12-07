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
