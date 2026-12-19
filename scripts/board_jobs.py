"""Daily public board snapshot. No user queries, accounts or third-party search APIs."""

from concurrent.futures import ThreadPoolExecutor
import json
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
    for role, slug in (("data-analyst", "shujufenxi"), ("algorithm-engineer", "suanfakaifa")):
        for short, city in (("sh", "上海"), ("bj", "北京"), ("sz", "深圳"), ("hz", "杭州"), ("gz", "广州")):
            yield LP, city, role, f"/city-{short}/career/{slug}/"


def candidates(base, role, soup):
    for a in soup.select("a[href]"):
        label = a.get_text(" ", strip=True).replace("-", " ")
        if not ROLES[role].search(label):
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
    if not ROLES[role].search(title.replace("-", " ")) or not 2 <= len(title) <= 150:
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
    if not 1 <= len(company) <= 100 or not posted <= updated <= now:
        return
    until = min(now + timedelta(hours=30), updated + timedelta(days=90 if expires else 30))
    if expires:
        until = min(until, expires)
    if until <= now:
        return
    return dict(title=title, company=company, city=city, url=url, checked=now.isoformat(),
                until=until.isoformat(), posted=posted.date().isoformat())


def download(url):
    # Only public directories and allowlisted canonical detail URLs. Refuse redirects.
    r = subprocess.run(["curl", "-q", "-fsS", "--compressed", "--max-time", "10",
                        "--max-filesize", "3000000", "-w", "\n%{http_code}", url],
                       capture_output=True, timeout=13, check=True)
    body, status = r.stdout.rsplit(b"\n", 1)
    if status != b"200":
        raise ValueError("status")
    return body.decode("utf-8")


def check_host(read, schedule, gap):
    rows, seen = [], set()
    deadline = time.monotonic() + 210

    def get(url):
        time.sleep(gap)
        return BeautifulSoup(read(url), "html.parser")

    for base, city, role, path in schedule:
        if time.monotonic() >= deadline:
            break
        count = tried = 0
        try:
            links = list(dict.fromkeys(candidates(base, role, get(base + path))))
        except (OSError, ValueError, subprocess.SubprocessError):
            print(city, role, base, "directory unavailable")
            continue
        for url in links:
            if url in seen:
                continue
            if count >= 4 or tried >= 6 or time.monotonic() >= deadline:
                break
            seen.add(url)
            tried += 1
            try:
                row = verify(base, city, role, url, get(url), datetime.now(CST))
            except (OSError, ValueError, TypeError, AttributeError, KeyError, subprocess.SubprocessError):
                continue
            if row:
                rows.append(row)
                count += 1
        print(city, role, base, count, "verified of", tried, flush=True)
    return rows


def build(read=download, schedule=None, gap=0.8):
    # Serial requests per source. A slow agency must not consume another site's budget.
    grouped = {}
    for item in schedule or plans():
        grouped.setdefault(item[0], []).append(item)
    with ThreadPoolExecutor(max_workers=3) as pool:
        tasks = [pool.submit(check_host, read, group, gap) for group in grouped.values()]
        rows = [row for task in tasks for row in task.result()]
    rows.sort(key=lambda row: row["posted"], reverse=True)
    return {"checked": datetime.now(CST).isoformat(), "jobs": rows}


if __name__ == "__main__":
    data = json.dumps(build(), ensure_ascii=False, separators=(",", ":"))
    Path("public/board-jobs.json").write_text(data, encoding="utf-8")
