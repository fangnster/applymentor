from datetime import datetime
import importlib.util
from pathlib import Path

from bs4 import BeautifulSoup

spec = importlib.util.spec_from_file_location("dashboard", Path(__file__).resolve().parents[1] / "analytics/dashboard.py")
dashboard = importlib.util.module_from_spec(spec)
spec.loader.exec_module(dashboard)


def test_private_community_rankings():
    def counter(metric, n, role="seeker", site="main", mode="live", day="2026-12-10"):
        return dict(day=day, metric=metric, n=n, area=role, mode=mode, site=site)
    rows = [
        counter("note_read_1", 2), counter("note_read_1", 2, site="backup"),
        counter("note_copy_1", 1), counter("note_plan_1", 2), counter("note_source_1", 3),
        counter("note_read_2", 2), counter("note_read_3", 9, "recruit"),
        counter("note_read_4", 88, mode="qa"), counter("forum_feedback", 5, "recruit"),
        counter("note_read_5", 99, day="2026-12-03"), counter("note_read_999", 6),
    ]
    doc = BeautifulSoup(dashboard.render(rows, datetime(2026,12,10)), "html.parser")
    overview = doc.select_one(".rankings").find_previous("table")
    assert [[c.text for c in tr.select("td")] for tr in overview.select("tbody tr")] == [
        ["求职", "6", "1", "2", "3", "0", "0", "0"], ["猎头", "9", "0", "0", "0", "0", "0", "5"]
    ]
    seeker, recruit = doc.select(".rankings aside")
    assert "#1 " in seeker.text and "#3 " in recruit.text and "#3 " not in seeker.text
    assert all(f"#{i} " not in doc.text for i in [2, 4, 5, 999])
    assert "88" in doc.select_one("details").text
    assert not doc.select("script,iframe,img")


def test_warning_counts_live_increments_only():
    def counter(n, mode="live", metric="open"):
        return dict(day="2026-12-10", metric=metric, n=n, area="home", mode=mode, site="main")
    for n, label in [(14000, "优先保留"), (17000, "暂停后续统计"), (20000, "已达上限")]:
        doc = dashboard.render([counter(n), counter(700, "qa"), counter(n, metric="_budget")],
                               datetime(2026, 12, 10))
        assert f"{n:,} / 20,000" in doc and label in doc
