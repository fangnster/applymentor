"""Daily public board snapshot. No user queries, accounts or third-party search APIs."""

from concurrent.futures import ThreadPoolExecutor
import json
import sys
import re
import subprocess
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urljoin, urlsplit

from bs4 import BeautifulSoup

CST = timezone(timedelta(hours=8))
LP = "https://www.liepin.com"
HAYS = "https://www.hays.com.hk"
PAGE = "https://www.michaelpage.com.hk"
DETAIL = {
    LP: r"/job/\d{5,14}\.shtml",
    HAYS: r"/job-detail/[a-z0-9%-]+_\d{5,12}",
    PAGE: r"/job-detail/[a-z0-9-]+/ref/jn-\d{6}-\d+",
}
ROLES = {
    "credit-analyst": re.compile(r"\bcredit (?:risk |research )?analyst\b", re.I),
    "data-analyst": re.compile(r"数据分析师|\bdata analyst\b", re.I),
    "ai": re.compile(r"(?:大模型|机器学习|深度学习|人工智能|多模态|强化学习|\b(?:AI|LLM)\b).{0,14}(?:工程师|算法|训练|推理|开发|研发|研究员|engineer)", re.I),
    "java": re.compile(r"(?<![a-z])java(?![a-z]).{0,10}(?:工程师|研发|开发|developer|engineer)", re.I),
    "frontend": re.compile(r"(?:web)?前端.{0,6}(?:工程师|研发|开发)|front ?end (?:developer|engineer)", re.I),
    "quant": re.compile(r"量化.{0,6}研究|quant(?:itative)? research", re.I),
    "securities": re.compile(r"证券分析师|证券研究员|equity (?:research|analyst)", re.I),
    "credit": re.compile(r"信贷(?:管理|风险|分析|审批)|信用(?:分析|风险|研究)", re.I),
    "algorithm-engineer": re.compile(r"算法工程师|\balgorithm engineer\b", re.I),
}
CLOSED = re.compile(
    r"停止招聘|暂停招聘|已下[架线]|职位已关闭|已过期|已结束招聘|已招满|职位不存在|"
    r"no longer (?:accepting|available)|(?:job|position|vacancy) (?:is |has )?(?:expired|closed|filled)|"
    r"applications (?:are |have )?closed|access verification|验证码登录", re.I
)


def plans():
    # A fixed traffic budget, independent of how many visitors use the workspaces.
    for role in ("credit-analyst", "data-analyst"):
        yield HAYS, "香港", role, f"/job-search/{role}-jobs-in-hong-kong"
        yield PAGE, "香港", role, f"/jobs/{role}"
    cities = (("sh", "上海"), ("bj", "北京"), ("sz", "深圳"), ("hz", "杭州"), ("gz", "广州"),
              ("nj", "南京"), ("cd", "成都"), ("wuhan", "武汉"), ("suzhou", "苏州"), ("xian", "西安"))
    topics = (("data-analyst", "shujufenxi"), ("ai", "damoxingsuanfa"),
              ("java", "java"), ("quant", "lianghuayanjiu"),
              ("frontend", "qianduankaifa"), ("algorithm-engineer", "suanfakaifa"),
              ("securities", "zhengquanfenxishi"), ("credit", "xindaiguanli"))
    # Stagger topics across cities so a slow host still yields a mix of roles.
    # Check data analysis in every city first. Rotate other topics so
    # the same cities do not lose their slot every day when the budget runs out.
    day = datetime.now(CST).date().toordinal()
    for role, slug in (topics[0], topics[5]):
        region = cities if role == "data-analyst" else cities[:5]
        start = day % len(region)
        for short, city in region[start:] + region[:start]:
            yield LP, city, role, f"/city-{short}/career/{slug}/"
    for offset in range(day, day + len(topics)):
        for i, (short, city) in enumerate(cities):
            role, slug = topics[(offset + i) % len(topics)]
            if role in ("data-analyst", "algorithm-engineer"):
                continue
            if i >= 5 and role in ("securities", "credit"):
                continue
            yield LP, city, role, f"/city-{short}/career/{slug}/"


def relevant(role, title):
    return (ROLES[role].search(title.replace("-", " "))
            and not re.search(r"培训|讲师|课程|销售|催收|招生|[<>@]|\d{10}", title))


def candidates(base, role, soup):
    for a in soup.select("a[href]"):
        label = a.get_text(" ", strip=True).replace("-", " ")
        if not relevant(role, label.split("【")[0]):
            continue
        u = urlsplit(urljoin(base, a["href"]))
        if (u.scheme == "https" and u.netloc == urlsplit(base).netloc
                and re.fullmatch(DETAIL[base], u.path)):
            yield base + u.path


def date(value, end=False):
    d = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if not d.tzinfo:
        d = d.replace(tzinfo=CST)
    if end and len(value) == 10:
        d += timedelta(days=1)
    return d


def clean(s):
    return " ".join(s.split())


def active(node):
    return (node and not node.has_attr("disabled") and "disabled" not in node.get("class", [])
            and node.get("aria-disabled") != "true" and not node.has_attr("hidden"))


def verify(base, city, role, url, soup, now):
    if CLOSED.search(soup.get_text(" ", strip=True)):
        return
    records = []
    for tag in soup.select('script[type="application/ld+json"]'):
        try:
            d = json.loads(tag.string or "", strict=False)
        except ValueError:
            continue
        if isinstance(d, dict):
            records.append(d)
    matches = [d for d in records if d.get("@type") == "JobPosting" and d.get("url") == url]
    if len(matches) != 1:
        return
    job = matches[0]
    title = clean(job["title"])
    if not relevant(role, title) or not 2 <= len(title) <= 150:
        return
    address = job["jobLocation"]["address"]
    locations = [clean(address.get(k, "")).lower().replace(" ", "")
                 for k in ("addressRegion", "addressLocality")]
    posted = date(job["datePosted"])
    expires = date(job["validThrough"], True) if "validThrough" in job else None
    if posted > now or (expires and expires <= now):
        return
    if base == LP:
        if locations[0] not in (city, city + "市") or not locations[1].startswith(city):
            return
        work = re.search(r"(?:base|工作地点|常驻|驻场)\s*[:：]?\s*([\u4e00-\u9fff]{2})", title, re.I)
        if work and work[1] != city:
            return
        changed = next((r.get("upDate") for r in records if r.get("@id") == url), None)
        if not changed:
            return
        updated = date(changed)
        button = soup.select_one("a.btn-main[data-jobid], a.btn-chat[data-jobid]")
        if (not active(button) or not re.fullmatch(r"\d{5,14}", button["data-jobid"])
                or not url.endswith(button["data-jobid"] + ".shtml")
                or not re.search("聊一聊|投递简历|立即沟通", button.get_text(strip=True))):
            return
        company = clean(job["hiringOrganization"]["name"])
    else:
        if city != "香港" or not all(loc in ("香港", "hongkong") for loc in locations):
            return
        updated = posted
        if base == HAYS:
            button = soup.select_one("button#gtm_job_desc_apply_btn")
            if not expires or not active(button) or button.get_text(strip=True).lower() != "apply now":
                return
            company = "Hays"
        else:
            button = soup.select_one("a.apply-job[href]")
            if not active(button) or urljoin(base, button["href"]) != url.replace("/job-detail/", "/job-apply/"):
                return
            company = "Michael Page"
    if not 1 <= len(company) <= 100 or re.search(r"[<>@]|\d{10}", company) or not posted <= updated <= now:
        return
    until = min(now + timedelta(hours=30), updated + timedelta(days=90 if expires else 30))
    if expires:
        until = min(until, expires)
    if until <= now:
        return
    return dict(title=title, company=company, city=city, url=url, checked=now.isoformat(),
                until=until.isoformat(), posted=posted.date().isoformat())


class AccessLimited(Exception):
    """Stop the host on access checks instead of retrying each topic."""


class Removed(Exception):
    """A detail URL explicitly returned 404 or 410."""


def download(url):
    # Only public directories and allowlisted canonical detail URLs. Refuse redirects.
    r = subprocess.run(["curl", "-q", "-sS", "--compressed", "--max-time", "10",
                        "--max-filesize", "3000000", "-w", "\n%{http_code}", url],
                       capture_output=True, timeout=13, check=True)
    body, status = r.stdout.rsplit(b"\n", 1)
    if status in (b"301", b"302", b"303", b"307", b"308", b"401", b"403", b"429"):
        raise AccessLimited()
    if status in (b"404", b"410"):
        raise Removed()
    if status != b"200":
        raise ValueError("status")
    return body.decode("utf-8")


def check_host(read, schedule, gap, unavailable=None, rejected=None, pending=None):
    rows, seen = [], set()
    unavailable = unavailable if unavailable is not None else set()
    rejected = rejected if rejected is not None else set()
    pending = pending if pending is not None else set()
    deadline = time.monotonic() + 400
    remaining = 160

    def get(url):
        nonlocal remaining
        remaining -= 1
        time.sleep(gap)
        page = BeautifulSoup(read(url), "html.parser")
        if page.title and re.search("安全验证|访问验证|人机验证|captcha", page.title.get_text(), re.I):
            raise AccessLimited()
        return page

    for base, city, role, path in schedule:
        if time.monotonic() >= deadline or remaining <= 0:
            unavailable.add(base)
            print(f"::warning::{base} scan budget reached")
            break
        count = tried = 0
        limit = 4 if base != LP or role == "data-analyst" else 2
        try:
            links = list(dict.fromkeys(candidates(base, role, get(base + path))))
        except AccessLimited:
            unavailable.add(base)
            print(f"::warning::{base} stopped at directory access check")
            break
        except (OSError, ValueError, Removed, subprocess.SubprocessError):
            unavailable.add(base)
            print(f"::warning::{base} directory unavailable for {city} {role}")
            continue
        for url in links:
            if url in seen:
                continue
            if count >= limit or tried >= limit + 1:
                break
            if remaining <= 0 or time.monotonic() >= deadline:
                unavailable.add(base)
                print(f"::warning::{base} scan budget reached during details")
                return rows
            seen.add(url)
            tried += 1
            try:
                row = verify(base, city, role, url, get(url), datetime.now(CST))
            except AccessLimited:
                unavailable.add(base)
                print(f"::warning::{base} stopped at detail access check")
                return rows
            except Removed:
                rejected.add(url)
                continue
            except (OSError, ValueError, TypeError, AttributeError, KeyError, subprocess.SubprocessError):
                pending.add(url)
                continue
            if row:
                rows.append(row)
                count += 1
            else:
                rejected.add(url)
        print(city, role, base, count, "verified of", tried, flush=True)
    return rows


def retain(rows, previous, unavailable, now, rejected=(), pending=()):
    # A blocked directory is not evidence of a vacancy closing. Never renew a timestamp.
    seen = {row["url"] for row in rows}
    for row in previous:
        if len(rows) >= 192:
            break
        try:
            url = row["url"]
            if url in seen or url in rejected:
                continue
            if not any((base in unavailable or url in pending) and
                       re.fullmatch(re.escape(base) + path, url) for base, path in DETAIL.items()):
                continue
            if set(row) != {"title", "city", "url", "posted", "checked", "until", "company"}:
                continue
            start = datetime.fromisoformat(row["checked"])
            end = datetime.fromisoformat(row["until"])
            if start <= now < end <= start + timedelta(hours=30):
                rows.append(row)
                seen.add(url)
        except (TypeError, KeyError, ValueError, OverflowError):
            continue


def build(read=download, schedule=None, gap=1.5, previous=()):
    unavailable, rejected, pending = set(), set(), set()
    # Serial requests per source. A slow agency must not consume another site's budget.
    grouped = {}
    for item in schedule or plans():
        grouped.setdefault(item[0], []).append(item)
    def scan(group):
        blocked, invalid, interrupted = set(), set(), set()
        found = check_host(read, group, gap, blocked, invalid, interrupted)
        return found, blocked, invalid, interrupted

    rows = []
    with ThreadPoolExecutor(max_workers=3) as pool:
        for found, blocked, invalid, interrupted in pool.map(scan, grouped.values()):
            rows.extend(found)
            unavailable.update(blocked)
            rejected.update(invalid)
            pending.update(interrupted)
    fresh = len(rows)
    retain(rows, previous, unavailable, datetime.now(CST), rejected, pending)
    print('verified', fresh, 'retained', len(rows) - fresh, 'unavailable details', len(pending))
    rows.sort(key=lambda row: row["posted"], reverse=True)
    return {"checked": datetime.now(CST).isoformat(), "jobs": rows}


if __name__ == "__main__":
    previous = []
    if len(sys.argv) == 2:
        try:
            previous = json.loads(Path(sys.argv[1]).read_text())["jobs"]
            if not isinstance(previous, list): previous = []
        except (OSError, TypeError, ValueError, KeyError):
            pass
    data = json.dumps(build(previous=previous), ensure_ascii=False, separators=(",", ":"))
    Path("public/board-jobs.json").write_text(data, encoding="utf-8")
