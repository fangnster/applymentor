"""Render a private snapshot from daily D1 totals. No public read endpoint."""
import argparse
from collections import Counter, defaultdict
import json
import os
import subprocess
from datetime import datetime, timedelta, timezone
from html import escape
from pathlib import Path

SITES = {"backup": "Cloudflare 主站", "main": "GitHub 备用站"}
AREAS = {"seeker": "求职", "recruit": "猎头"}
SOURCES = {
    "direct": "直接或未知",
    **json.loads(Path(__file__).with_name("channels.json").read_text(encoding="utf-8")),
    "search": "搜索引擎",
    "other": "其他",
}
STYLE = """
*{box-sizing:border-box}body{margin:0;background:#f4f7f6;color:#15363a;font:15px/1.6 system-ui,sans-serif}
.rankings{grid-template-columns:repeat(auto-fit,minmax(min(100%,450px),1fr));gap:20px}
.rankings aside{min-width:0}.rankings td,.rankings th{padding:8px;font-size:13px}
.rankings td:first-child{white-space:normal;min-width:115px}h3{font-size:16px;margin:12px 0 6px}
.rankings tbody tr:first-child{background:#ecf8f4;color:#084f48}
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


def catalogue():
    # Permanent numbers link the bilingual source directory to the counters.
    topic = ""
    notes = {}
    for line in (Path(__file__).resolve().parents[1] / "docs/field-notes.zh-CN.md").read_text(encoding="utf8").splitlines():
        if line.startswith("## "):
            topic = line[3:]
        elif line.startswith("### "):
            number, title = line[4:].split(". ", 1)
            if not topic or number in notes:
                raise ValueError("Check community catalogue numbering")
            notes[number] = (topic, title)
    return notes


def community(rows, days, mode="live"):
    notes = catalogue()
    totals = []
    rankings = []
    for area, name in AREAS.items():
        counts = Counter()
        by_note = defaultdict(Counter)
        by_topic = defaultdict(Counter)
        for r in rows:
            if r["day"] not in days or r["mode"] != mode or r["area"] != area:
                continue
            action, _, number = r["metric"].rpartition("_")
            if action not in ("note_read", "note_copy", "note_source", "note_plan") or number not in notes:
                if r["metric"] in ("forum_question", "forum_feedback", "forum_draft"):
                    counts[r["metric"]] += int(r["n"])
                continue
            for group in (counts, by_note[number], by_topic[notes[number][0]]):
                group[action] += int(r["n"])

        def values(c):
            return [c[k] for k in ("note_read", "note_copy", "note_plan", "note_source")]

        def rank(data, label):
            eligible = [(k, c) for k, c in data.items() if c["note_read"] >= 3]
            eligible.sort(key=lambda pair: (-pair[1]["note_read"], -pair[1]["note_copy"], -pair[1]["note_plan"], pair[0]))
            if not eligible:
                return "<p>暂无达到 3 次阅读的条目</p>"
            return table("名称 阅读 复制 写入计划 查看原帖", [[label(k), *values(c)] for k, c in eligible[:10]])

        totals.append([name, *values(counts), counts["forum_question"], counts["forum_draft"], counts["forum_feedback"]])
        if mode == "live":
            rankings.append(f'<h3>{name} · 热门岗位方向</h3>' + rank(by_topic, str)
                            + f'<h3>{name} · 热门经验</h3>' + rank(by_note, lambda k: f'#{k} {notes[k][1]}'))
    overview = table("视角 阅读 复制经验 写入计划 查看原帖 复制问题 打开草稿 反馈成功", totals)
    if mode == "qa":
        return overview
    return f"""<h2>经验广场 · 近 7 天</h2>
<p>主备站合计，按阅读时的求职或猎头视角区分。正文在前台至少 60% 可见满 4 秒计一次阅读。卡片操作按本次页面、视角、卡号和动作去重，刷新后可重复。</p>
{overview}
<p>复制成功不代表已转发，打开草稿不代表发布。反馈只计收到提交成功确认的次数，撤回不回减。问题、草稿和反馈均不归到某张卡。</p>
<section class="rankings">{''.join('<aside>'+row+'</aside>' for row in rankings)}</section>
<p>按公开卡片主分类归入岗位方向，不代表用户的实际职位。每榜至少 3 次阅读才列出，按阅读、复制、写入计划依次排序，最多 10 条。首屏推荐可能带来更多阅读，次数不等于人数。</p>"""


def funnel(n, mode="live"):
    def rate(value, base):
        if value > base:
            return "待核对"
        return f"{value/base:.1%}" if base else "—"

    def stage(value, base):
        return f"{value} · {rate(value, base)}" if base is not None else str(value)

    home = n("flow_home_open", "home", mode=mode)
    data = []
    for area, name in AREAS.items():
        def counts(source):
            return [n(f"flow_{source}_{step}", area, mode=mode)
                    for step in ("open", "search", "result", "save")]
        linked, direct = counts("home"), counts("other")
        for via, path, base in [("首页进入", linked, home), ("直达等", direct, None),
                                 ("全部入口", [a+b for a, b in zip(linked, direct)], None)]:
            opened, searched, found, saved = path
            data.append([name + " · " + via, stage(opened, base), stage(searched, opened),
                         stage(found, searched), stage(saved, found),
                         rate(saved, searched), rate(saved, base if base is not None else opened)])
    return (f'<h3>顺序转化 · 近 7 天 · 共享首页 {home} 浏览器人次</h3>'
            + table("工作台与来源 进入工作台 主动搜索 有新结果 收藏或入选 搜索→保存 起点→保存", data))


def channels(n, mode="live"):
    """Use only matched opt-in visit denominators. Never divide by old src_* totals."""
    threshold = 5 if mode == "live" else 1

    def rate(value, base):
        if value > base:
            return "待核对"
        return f"{value/base:.1%}" if base else "—"

    output = []
    for area, name in AREAS.items():
        goal = "收藏职位" if area == "seeker" else "加入名单"
        data = []
        for source, label in SOURCES.items():
            prefix = "channel_" + source + "_"
            visits = n(prefix + "visit", "site", mode=mode)
            if visits < threshold:
                continue
            opened, searched, found, saved = [
                n(prefix + step, area, mode=mode)
                for step in ("open", "search", "result", "save")]
            if opened < threshold:
                data.append([label, visits, "样本不足"] + ["—"] * 7)
                continue
            if not visits >= opened >= searched >= found >= saved:
                data.append([label, visits, "待核对"] + ["—"] * 7)
                continue
            data.append([label, visits, f"{opened} · {rate(opened, visits)}",
                         f"{searched} · {rate(searched, opened)}",
                         f"{found} · {rate(found, searched)}", f"{saved} · {rate(saved, found)}",
                         rate(searched, visits), rate(saved, visits), rate(saved, opened), rate(saved, searched)])
        columns = f"渠道 访问 进入工作台 主动搜索 有新结果 {goal} 访问→搜索 访问→保存 进入→保存 搜索→保存"
        output.append(f'<h3>推广渠道 · {name} · 近 7 天</h3>' +
                      (table(columns, data) if data else "<p>暂无达到展示门槛的渠道。</p>"))
    return "".join(output)


def render(rows, now):
    days = [(now.date() - timedelta(days=i)).isoformat() for i in range(14)]

    def n(metric, area=None, site=None, dates=days[:7], mode="live"):
        return sum(int(r["n"]) for r in rows if r["metric"] == metric and r["mode"] == mode
                   and r["day"] in dates and (not area or area == r["area"])
                   and (not site or site == r["site"]))

    def starts():
        data = []
        for area, name in AREAS.items():
            opened, searched = [
                sum(n(f"flow_{via}_{step}", area) for via in ("home", "other"))
                for step in ("open", "search")]
            gap = opened - searched
            hint = ("待核对" if gap < 0 else "样本不足" if opened < 5 else
                    f"{searched / opened:.1%}")
            data.append([name, n("open", area), opened, searched, gap if gap >= 0 else "—", hint])
        return table("工作台 打开次数 进入浏览器日 主动搜索浏览器日 未记录搜索的浏览器日 搜索率", data)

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

    spent = sum(int(r["n"]) for r in rows if r["day"] == days[0] and r["mode"] == "live"
                and r["metric"] != "_budget")
    pressure = ("已达上限" if spent >= 20000 else "暂停后续统计" if spent >= 17000 else
                "优先保留打开、搜索和保存" if spent >= 14000 else "正常")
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
    empty = "" if n("open") else "<p>最近 7 天未收到首页或工作台的正式打开计数。广场操作单列。</p>"
    return f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline'">
<title>千里策 · 流量看板</title><style>{STYLE}</style><main>
<small>ApplyMentor　 /　 私人快照　 ·　 北京时间 {now:%Y-%m-%d %H:%M}</small>
<h1>千里策 · 流量看板</h1>
<p>正式统计　{days[6]} 至 {days[0]}（含今天）　·　仅含主动同意的访问</p>
<section>{''.join(f'<article>{label}<b>{v:,}</b></article>' for label, v in cards)}</section>{empty}
<p>今日正式计数预算 {spent:,} / 20,000（{spent/20000:.1%}） · {pressure}。达到 70% 或 85% 后客户端分级减少统计，数据可能不完整。此预算不代表平台账户总额度。</p>
<h2>打开工作台后有多少浏览器日发生主动搜索</h2>{starts()}
<p>打开次数包含刷新和重复进入。后四列仅看同意转化统计的样本，每个站点、浏览器和北京时间日期计一次。少于 5 个浏览器日不解读比例。</p>
<p>未记录搜索不等于退出。填入示例、查看本机预览或缓存、打开外站、手动录入以及同意前的操作都不计入主动搜索。网络故障也可能漏报。</p>
<h2>从访问到收藏职位或加入候选名单</h2>{funnel(n)}
<p>每格显示浏览器人次和相对上一步的比例。首页进入以共享首页为起点，须从该页点击进入。直达等和全部入口以工作台为起点。两侧可能重叠，不能相加推算人数。</p>
<p>仅含同意新增统计后、同站同浏览器在北京时间同一天按顺序完成的步骤。每侧按首次入口归类，每步最多一次。手动添加、旧缓存和后台刷新不算搜索转化。旧数据不回填。分母为零显示 —，倒挂标待核对。小样本、跨天和漏报可能影响判断。</p>
<h2>哪些渠道带来了实际使用</h2>
<p>仅含同意渠道转化统计的浏览器人次。按每站当天首次成功计数的来源归类。访问涵盖首页和直达，两侧共用该渠道访问量，不能相加。中间四列显示数量和相对上一步的比例。</p>
<p>渠道访问不足 5 人次不展示，该侧进入不足 5 人次不展开。小样本仅供观察。来源可能受转发、隐私设置或缺失标签影响，无法确认的访问不分配给已知渠道。旧来源总量不作转化分母。</p>
{channels(n)}
<h2>猎头试用 · 每日去重</h2>{recruitment}
<p>同一浏览器在同一站点每天每项只计一次，中英文合并。只看主动搜索和成功加入名单，两项独立计数，不能据此认定是同一批人。上线前未记录这两项。</p>
<h2>两个工作台</h2>{breakdown("live")}
{community(rows,days[:7])}
<h2>站点与来源</h2>{stats}<p>{chips or '暂无正式访问来源'}</p>
<h2>每日趋势</h2>{daily}
<h2>首次访问后第七天回访</h2>
<p>{days[13]} 至 {days[8]} 首访，观察至昨天　·　{retention}</p>
<details open><summary>测试区 · 近 7 天，已从上方排除</summary>{breakdown("qa")}<h3>经验广场 · 测试</h3>{community(rows,days[:7],"qa")}{funnel(n,"qa")}{channels(n,"qa")}
<p>Cloudflare 主站首页 {n("open","home","backup",mode="qa")} 次 · GitHub 备用站首页 {n("open","home","main",mode="qa")} 次 · 浏览器人次 {n("browser",mode="qa")}</p></details>
<footer>同一浏览器在同一站点每天计一次，跨天或跨站会重复。首访以本机首次成功计数为准。来源取当天首次计数。清除存储、网络故障或拒绝统计会影响结果。<br>
除渠道、顺序转化与每日去重表外，搜索和保存均为操作次数。加星和赞助只代表点击。快照不会自动联网，请重新运行刷新工具查看最新数据。</footer></main></html>"""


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
        "SELECT day,mode,site,area,metric,n FROM traffic WHERE day >= date('now','+8 hours','-13 days') AND metric != '_budget' ORDER BY day DESC"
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
