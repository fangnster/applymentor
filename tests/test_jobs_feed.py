from datetime import datetime, timedelta, timezone
import json
from scripts import jobs


def test_date_location_and_path(monkeypatch):
    listings = [
        dict(title="Hong Kong Credit Analyst", locationsText="Mumbai", externalPath="/job/India/Analyst_13"),
        dict(title="Credit Analyst", locationsText="Hong Kong", externalPath="/job/../other"),
        dict(title="Officer, Credit Analyst", locationsText="Kowloon  Hong Kong", externalPath="/job/Kowloon/Officer_123"),
    ]
    monkeypatch.setattr(jobs, "request", lambda *args: {"jobPostings": listings})
    assert list(jobs.workday(jobs.BOARDS[0])) == [
        dict(title="Officer, Credit Analyst", city="Hong Kong",
             url="https://citi.wd5.myworkdayjobs.com/en-US/2/job/Kowloon/Officer_123")
    ]


def test_refresh_keeps_dates_only_for_temporarily_unavailable_feeds(tmp_path, monkeypatch):
    path = tmp_path / "feed.json"
    now = datetime.now(timezone.utc)

    def row(name, days):
        return dict(source=name, title=name, city='Shanghai', url='https://example.org/' + name,
                    checked=(now - timedelta(days=days)).isoformat())

    path.write_text(json.dumps(dict(jobs=[row('tencent', 2), row('standard', 8), row('flexport', 1)])))
    monkeypatch.setattr(jobs, 'collect', lambda key: [] if key == 'flexport' else None)
    jobs.build(path)
    assert json.loads(path.read_text())['jobs'] == [row('tencent', 2)]


def test_offices_and_title_conflicts(monkeypatch):
    assert not jobs.location_consistent("Hong Kong", "Credit Analyst, Tokyo")
    assert not jobs.location_consistent("上海", "商业分析（广州/深圳）")
    assert jobs.location_consistent("上海", "经营分析师(北京/上海/深圳)")
    assert jobs.location_consistent("上海", "数据分析师（海外）")
    rows = [dict(title='Credit Analyst', locationsText=place, externalPath='/job/Office/Analyst_12')
            for place in ['One Island East', 'Shanghai', '3 Locations']]
    monkeypatch.setattr(jobs, 'request', lambda *args: {'jobPostings': rows})
    assert len(list(jobs.workday(next(b for b in jobs.BOARDS if b[0] == 'dbs')))) == 1


def test_bochk_deduplicates_and_excludes_non_hk_and_other_tenants(monkeypatch):
    page = b'''Bank of China (Hong Kong) search-keyword
    <a class="job-link" href="/798/cw/en/job/111/role">Credit Analyst</a>
    <a class="job-link" href="/798/cw/en/job/111/role">Credit Analyst</a>
    <a class="job-link" href="/798/cw/en/job/112/role">Credit Analyst (Macau Office)</a>
    <a class="job-link" href="/799/cw/en/job/113/other">Credit Analyst</a>
    <a class="job-link" href="/798/cw/en/job/114/other">Credit Card Sales</a>'''
    monkeypatch.setattr(jobs.subprocess, "check_output", lambda *a, **kw: page)
    assert list(jobs.bochk()) == [dict(title="Credit Analyst", city="Hong Kong",
                                       url="https://careers.pageuppeople.com/798/cw/en/job/111/role")]


def test_mainland_official_lists(monkeypatch):
    rows = [dict(recruitStatus=status, workplace=city, positionName="数据分析", positionId=ident)
            for status, city, ident in [('in_recruitment', '北京市，上海市', 111),
                                        ('closed', '上海市', 112), ('in_recruitment', '北京市', 113),
                                        ('in_recruitment', '上海市', '../114')]]
    monkeypatch.setattr(jobs, 'request', lambda *a: dict(statusCode=200, data=dict(list=rows)))
    assert [r['url'] for r in jobs.xiaohongshu()] == ['https://job.xiaohongshu.com/social/position/111']
    rows = [dict(title='数据分析师', jobNature='全职', id=i,
                 addressDetailList=[dict(addressDetail=city)]) for i, city in enumerate(['深圳', '上海'])]
    monkeypatch.setattr(jobs, 'request', lambda *a: dict(code=0, data=dict(list=rows)))
    assert [r['url'] for r in jobs.mihoyo()] == ['https://jobs.mihoyo.com/#/position/1']
