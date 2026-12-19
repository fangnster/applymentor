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


def test_ordered_conversion_has_shared_home_and_separate_denominators():
    def row(area, event, n, mode="live", site="main"):
        return dict(area=area, metric=event, n=n, mode=mode, site=site, day="2026-12-10")
    rows = [row("home", "flow_home_open", 10), row("home", "open", 88),
            row("seeker", "flow_home_open", 4), row("seeker", "flow_home_search", 3),
            row("seeker", "flow_home_result", 2), row("seeker", "flow_home_save", 1),
            row("seeker", "flow_other_open", 1, site="backup"), row("seeker", "save", 37),
            row("seeker", "flow_home_save", 20, mode="qa"), row("recruit", "flow_other_save", 1)]
    doc = BeautifulSoup(dashboard.render(rows, datetime(2026,12,10)), "html.parser")
    title = doc.find("h3", string=lambda t: t and "共享首页 10 " in t)
    data = [[c.text for c in tr.select("td")] for tr in title.find_next("table").select("tbody tr")]
    assert data[0] == ["求职 · 首页进入", "4 · 40.0%", "3 · 75.0%", "2 · 66.7%",
                       "1 · 50.0%", "33.3%", "10.0%"]
    assert data[1][1:3] == ["1", "0 · 0.0%"]
    assert data[2][-1] == "20.0%"
    assert data[3][-2] == "—" and "待核对" in data[4][-1]
