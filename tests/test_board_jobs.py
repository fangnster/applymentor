import json
from datetime import datetime, timedelta

from bs4 import BeautifulSoup
import pytest
from scripts import board_jobs as b


def page(html):
    return BeautifulSoup(html, "html.parser")


def test_strict_discovery_and_transport_failure():
    html = """
    <a href="//evil.invalid/job/1987654321.shtml">数据分析师</a>
    <a href="/job/1987654320.shtml">商业分析师</a>
    <a href="/job/1987654321.shtml?q=tracking">数据分析师</a>
    <a href="/job/1987654321.shtml">数据分析师</a>
    """
    seen = []

    def read(url):
        seen.append(url)
        if "career" in url:
            return html
        raise OSError()

    schedule = [(b.LP, "上海", "data-analyst", "/city-sh/career/shujufenxi/")]
    assert b.build(read, schedule, 0)["jobs"] == []
    assert seen == [b.LP + schedule[0][3], b.LP + "/job/1987654321.shtml"]


@pytest.mark.parametrize("base", [b.HAYS, b.PAGE, b.LP])
def test_board_evidence(base):
    now = datetime.now(b.CST)
    url = base + {b.HAYS: "/job-detail/credit-analyst_1234567",
                  b.PAGE: "/job-detail/credit-analyst/ref/jn-012026-1234567",
                  b.LP: "/job/1987654321.shtml"}[base]
    city, role, title, place = ("上海", "data-analyst", "数据分析师", "上海") if base == b.LP else (
        "香港", "credit-analyst", "Credit Analyst", "Hong Kong")
    job = {"@type": "JobPosting", "url": url, "title": title, "datePosted": now.date().isoformat(),
           "hiringOrganization": {"name": "Test"},
           "jobLocation": {"address": {"addressRegion": place, "addressLocality": place}}}
    if base == b.HAYS:
        job["validThrough"] = (now + timedelta(minutes=5)).isoformat()
    meta = {"@id": url, "upDate": now.isoformat()}
    button = {b.HAYS: '<button id="gtm_job_desc_apply_btn">Apply Now</button>',
              b.PAGE: '<a class="apply-job" href="' + url.replace("/job-detail/", "/job-apply/") + '">Apply</a>',
              b.LP: '<a class="btn-main" data-jobid="87654321">聊一聊</a>'}[base]

    def verify(body=button, **changes):
        data = "".join('<script type="application/ld+json">' + json.dumps(o) + '</script>'
                       for o in (meta, {**job, **changes}))
        return b.verify(base, city, role, url, page(data + body), now)

    valid = verify()
    assert valid["title"] == title
    assert b.date(valid["until"]) <= now + timedelta(hours=30)
    if base == b.HAYS:
        assert valid["until"] == job["validThrough"]
    assert not verify("")
    assert not verify(button + "该职位已暂停招聘")
    assert not verify(button + "This job has expired")
    assert not verify(button.replace(">", " disabled>", 1))
    assert not verify(url=url+"1")
    assert not verify(title="Office assistant")
    assert not verify(validThrough=(now - timedelta(seconds=1)).isoformat())
    assert not verify(jobLocation={"address": {"addressRegion": "Other", "addressLocality": "Other"}})
