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


def test_fixed_budget_and_stop_on_verification():
    plan = [p for p in b.plans() if p[0] == b.LP]
    cities = {p[1] for p in plan}
    assert len(cities) == 10 and len(plan) == len({p[3] for p in plan})
    assert {p[1] for p in plan[:10] if p[2] == 'data-analyst'} == cities
    for city in cities:
        assert {'ai', 'java', 'frontend', 'quant', 'data-analyst'} <= {p[2] for p in plan if p[1] == city}
    calls = []

    def read(url):
        calls.append(url)
        return "<title>安全验证</title>"

    assert not b.build(read, plan, gap=0)['jobs']
    assert len(calls) == 1
    assert b.relevant('java', 'Java后端开发')
    assert not b.relevant('java', 'JavaScript工程师')
    assert not b.relevant('ai', '大模型开发培训讲师')
    assert not b.relevant('quant', '量化交易软件开发')


def test_only_unexpired_rows_of_blocked_host_survive_once():
    now = datetime.now(b.CST)
    current = dict(url=b.LP + "/job/1234567890.shtml", title="数据分析师", city="上海",
                   company="示例", checked=(now - timedelta(hours=4)).isoformat(),
                   posted=now.date().isoformat(), until=(now + timedelta(hours=2)).isoformat())
    stale = dict(current, url=b.LP + "/job/1234567891.shtml", until=now.isoformat())
    invalid = dict(current, url=b.LP + "/job/1234567892.shtml", until=(now + timedelta(hours=32)).isoformat())
    unavailable = [(b.LP, "上海", "data-analyst", "/career/")]
    def limited(_):
        raise b.AccessLimited()
    prev = [stale, current, current, invalid, dict(current, url=current["url"]+"?tag=bad")]
    assert b.build(limited, unavailable, 0, prev)["jobs"] == [current]
    assert not b.build(lambda _: "<html></html>", unavailable, 0, prev)["jobs"]
    rows = [dict(current, title="今天核实")]
    b.retain(rows, prev, {b.LP}, now)
    assert len(rows) == 1 and rows[0]["title"] == "今天核实"


@pytest.mark.parametrize('status', [404, 410])
def test_removed_detail_is_not_revived_by_later_outage(status, monkeypatch):
    class Response:
        stdout = f"gone\n{status}".encode()

    monkeypatch.setattr(b.subprocess, 'run', lambda *args, **kwargs: Response())
    now = datetime.now(b.CST)
    path = b.LP + '/job/840001.shtml'
    record = dict(url=path, title='数据分析师', city='杭州', company='示例',
                  posted=now.date().isoformat(), checked=now.isoformat(),
                  until=(now + timedelta(hours=1)).isoformat())

    def read(url):
        if url.endswith('/first'):
            return f'<a href="{path}">数据分析师</a>'
        if url == path:
            return b.download(url)
        raise b.AccessLimited()

    plan = [(b.LP, '杭州', 'data-analyst', path) for path in ('/first', '/second')]
    assert b.build(read, plan, gap=0, previous=[record])['jobs'] == []


def test_interrupted_detail_does_not_renew_other_rows():
    now = datetime.now(b.CST)
    live = dict(url=b.PAGE + '/job-detail/finance/ref/jn-041234-5',
                title='Credit Analyst', city='香港', company='Example',
                posted=now.date().isoformat(), checked=now.isoformat(),
                until=(now + timedelta(hours=1)).isoformat())
    unrelated = dict(live, url=live['url'] + '6')

    def read(url):
        if url == live['url']:
            raise TimeoutError()
        return f'<a href="{live["url"]}">Credit Analyst</a>'

    result = b.build(read, [(b.PAGE, '香港', 'credit-analyst', '/list')], 0, [unrelated, live])
    assert result['jobs'] == [live]
