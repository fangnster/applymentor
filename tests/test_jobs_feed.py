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
