"""Render a private snapshot from daily D1 totals. No public read endpoint."""
import argparse
import json
import os
import subprocess
from datetime import datetime, timedelta, timezone
from html import escape
from pathlib import Path

SITES = {"main": "主站", "backup": "备用站"}
AREAS = {"seeker": "求职", "recruit": "猎头"}
SOURCES = dict(direct="直接或未知", profile="个人主页", github="GitHub", linkedin="LinkedIn",
               v2ex="V2EX", maimai="脉脉", reddit="Reddit", search="搜索引擎",
               **{"class": "同学群"}, phd="博士群", other="其他")
STYLE = """
*{box-sizing:border-box}body{margin:0;background:#f4f7f6;color:#15363a;font:15px/1.6 system-ui,sans-serif}
main{max-width:1120px;margin:auto;padding:36px 4%}small,p,th{color:#516d71}h1,h2,p{margin:0 0 8px}
h2{font-size:18px;margin-top:26px}b{display:block;font-size:30px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin:20px 0}
article,div{background:white;border:1px solid #d9e4e1;border-radius:14px;overflow:auto}
article{padding:15px}article:first-child{background:#095d52;color:white}table{width:100%;border-collapse:collapse;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
td,th{padding:10px 14px;border-bottom:1px solid #edf2f1}th{font-size:13px;font-weight:550;background:#f9fbfa}
td:first-child,th:first-child{text-align:left}summary{cursor:pointer;font-weight:600;margin:24px 0 8px}
span{display:inline-block;margin:4px 8px 0 0;border-radius:8px;background:#e2eeeb;padding:6px 12px}
footer{margin-top:24px;font-size:13px;color:#516d71}tr:last-child td{border:0}
"""


def table(columns, rows):
    def cells(tag, entries):
        return "<tr>" + "".join(f"<{tag}>{escape(str(v))}</{tag}>" for v in entries) + "</tr>"
    return ("<div><table><thead>" + cells("th", columns.split()) + "</thead><tbody>"
            + "".join(cells("td", row) for row in rows) + "</tbody></table></div>")


def render(rows, now):
    days = [(now.date() - timedelta(days=i)).isoformat() for i in range(14)]

    def n(metric, area=None, site=None, dates=days[:7], mode="live"):
        return sum(int(r["n"]) for r in rows if r["metric"] == metric and r["mode"] == mode
                   and r["day"] in dates and (not area or area == r["area"])
                   and (not site or site == r["site"]))

    def breakdown(mode):
        return table("站点 工作台 打开 搜索 有结果 保存 加星点击 赞助点击", [
            [s, a] + [n(m, area, site, mode=mode) for m in
                      ("open", "search", "result", "save", "star", "support")]
            for site, s in SITES.items() for area, a in AREAS.items()])

    def summary(d):
        def value(m, area=None):
            return n(m, area, dates=[d])
        return [d, value("browser"), value("first"), value("open", "home"),
                value("open", "seeker"), value("open", "recruit"), value("search"),
                value("result"), value("save"), value("d7")]

    cards = [("今日浏览器", n("browser", dates=days[:1])), ("近 7 天浏览器人次", n("browser")),
             ("主动搜索", n("search")), ("有结果的搜索", n("result")), ("收藏或加入名单", n("save"))]
    recruitment = table("日期 主动搜索的浏览器 加入候选名单的浏览器", [
        [d, n("search_browser", "recruit", dates=[d]), n("save_browser", "recruit", dates=[d])]
        for d in days[:7]])
    chips = "".join(f"<span>{label} · {n('src_'+k)}</span>" for k, label in SOURCES.items() if n("src_"+k))
    base, back = n("first", dates=days[8:14]), n("d7", dates=days[1:7])
    retention = f"{back} / {base}（{back/base:.1%}）" if base else "暂无满七天的首访样本"
    stats = table("站点 浏览器人次 首访 首页打开 加星点击 赞助点击", [
        [label, n("browser", site=k), n("first", site=k), n("open", "home", k),
         n("star", site=k), n("support", site=k)] for k, label in SITES.items()])
    daily = table("日期 浏览器 首访 首页 求职 猎头 搜索 有结果 保存 第七天回访", [summary(d) for d in days[:7]])
    empty = "" if n("open") else "<p>最近 7 天尚未收到正式访问计数。测试结果在下方单列。</p>"
    return f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline'">
<title>千里策 · 流量看板</title><style>{STYLE}</style><main>
<small>ApplyMentor　 /　 私人快照　 ·　 北京时间 {now:%Y-%m-%d %H:%M}</small>
<h1>千里策 · 流量看板</h1>
<p>正式统计　{days[6]} 至 {days[0]}（含今天）　·　仅含主动同意的访问</p>
<section>{''.join(f'<article>{label}<b>{v:,}</b></article>' for label, v in cards)}</section>{empty}
<h2>猎头试用 · 每日去重</h2>{recruitment}
<p>同一浏览器在同一站点每天每项只计一次，中英文合并。只看主动搜索和成功加入名单，两项独立计数，不能据此认定是同一批人。上线前未记录这两项。</p>
<h2>两个工作台</h2>{breakdown("live")}
<h2>站点与来源</h2>{stats}<p>{chips or '暂无正式访问来源'}</p>
<h2>每日趋势</h2>{daily}
<h2>首次访问后第七天回访</h2>
<p>{days[13]} 至 {days[8]} 首访，观察至昨天　·　{retention}</p>
<details open><summary>测试区 · 近 7 天，已从上方排除</summary>{breakdown("qa")}
<p>主站首页 {n("open","home","main",mode="qa")} 次 · 备用站首页 {n("open","home","backup",mode="qa")} 次 · 浏览器人次 {n("browser",mode="qa")}</p></details>
<footer>同一浏览器在同一站点每天计一次，跨天或跨站会重复。首访以本机首次成功计数为准。来源取当天首次计数。清除存储、网络故障或拒绝统计会影响结果。<br>
搜索和保存是操作次数，无法追踪个人转化。加星和赞助只代表点击。快照不会自动联网，请重新运行刷新工具查看最新数据。</footer></main></html>"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    dest = args.output.resolve()
    if dest.suffix != ".html" or Path(__file__).resolve().parents[1] in dest.parents:
        parser.error("Choose an HTML file outside the project.")
    raw = subprocess.check_output([
        os.environ.get("WRANGLER", "wrangler"), "d1", "execute", "applymentor-usage",
        "--remote", "--json", "--command",
        "SELECT day,mode,site,area,metric,n FROM traffic ORDER BY day DESC"
    ], env={**os.environ, "WRANGLER_SEND_METRICS": "false"})
    data = json.loads(raw)[0]
    if not data.get("success"):
        raise SystemExit("Could not refresh the report.")
    report = render(data["results"], datetime.now(timezone(timedelta(hours=8))))
    tmp = dest.with_suffix(".html.tmp")
    tmp.write_text(report, encoding="utf-8")
    tmp.chmod(0o600)
    tmp.replace(dest)


if __name__ == "__main__":
    main()
