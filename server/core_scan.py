"""Public HTTPS job sources. Pin validated addresses for user-supplied URLs."""

import hashlib
import html
import ipaddress
import json
import re
import socket
import xml.etree.ElementTree as ET
from datetime import UTC, date, datetime
from typing import Literal
from urllib.parse import parse_qs, urljoin, urlsplit

import urllib3
from bs4 import BeautifulSoup
from fastapi import HTTPException
from pydantic import BaseModel, Field


class Scan(BaseModel):
    source: Literal["greenhouse", "lever", "ashby", "arbeitnow", "v2ex", "url"]
    query: str = Field(min_length=1, max_length=2048)


def public_url(url):
    try:
        parsed = urlsplit(url)
        if (
            parsed.scheme != "https"
            or not parsed.hostname
            or parsed.username is not None
            or parsed.port not in (443, None)
            or "\\" in url
            or any(c.isspace() for c in url)
        ):
            raise ValueError
        return parsed
    except ValueError:
        raise HTTPException(
            400, "Use a public HTTPS URL without credentials or a custom port."
        )


def fetch(url, *, fixed_board=False):
    for _ in range(4):
        parsed = public_url(url)
        host = parsed.hostname.encode("idna").decode()
        if fixed_board:
            # Only these hardcoded API origins use normal system resolution.
            # The caller controls a validated slug and redirects are forbidden.
            if host not in {
                urlsplit(template).hostname for template in BOARDS.values()
            }:
                raise HTTPException(400, "Unknown board provider.")
            destination = host
        else:
            addresses = [
                ipaddress.ip_address(row[4][0])
                for row in socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
            ]
            if not addresses or any(
                not ip.is_global or ip.is_multicast or ip in NAT64 for ip in addresses
            ):
                raise HTTPException(400, "Only public hosts are allowed.")
            destination = str(addresses[0])
        with urllib3.HTTPSConnectionPool(
            destination,
            port=443,
            server_hostname=host,
            assert_hostname=host,
            cert_reqs="CERT_REQUIRED",
            timeout=urllib3.Timeout(connect=6, read=15),
        ) as pool:
            target = parsed._replace(
                scheme="", netloc="", fragment="", path=parsed.path or "/"
            ).geturl()
            with pool.urlopen(
                "GET",
                target,
                headers={
                    "Host": host,
                    "User-Agent": "ApplyMentor/1",
                    "Accept-Encoding": "identity",
                },
                redirect=False,
                retries=False,
                preload_content=False,
            ) as res:
                if not fixed_board and res.status in (301, 302, 303, 307, 308):
                    url = urljoin(url, res.headers["Location"])
                    continue
                if res.status != 200:
                    raise HTTPException(502, f"Job source returned HTTP {res.status}.")
                raw = res.read(8_000_001, decode_content=False)
                if len(raw) > 8_000_000:
                    raise HTTPException(413, "Job source exceeds 8 MB.")
                return raw.decode("utf-8-sig", errors="replace")
    raise HTTPException(502, "Too many redirects.")


NAT64 = ipaddress.ip_network("64:ff9b::/96")
BOARDS = {
    "v2ex": "https://www.v2ex.com/feed/jobs.xml",
    "arbeitnow": "https://www.arbeitnow.com/api/job-board-api",
    "greenhouse": "https://boards-api.greenhouse.io/v1/boards/{}/jobs?content=true",
    "lever": "https://api.lever.co/v0/postings/{}?mode=json",
    "ashby": "https://api.ashbyhq.com/posting-api/job-board/{}",
}


def endpoint(spec):
    query = spec.query.strip()
    if spec.source == "url":
        public_url(query)
        return query
    if spec.source in ("arbeitnow", "v2ex"):
        if query != "latest":
            raise HTTPException(400, "Use latest for this public feed.")
        return BOARDS[spec.source]
    if "://" in query:
        parsed = public_url(query)
        parts = parsed.path.strip("/").split("/")
        hosts = {
            "greenhouse": {
                "boards.greenhouse.io",
                "job-boards.greenhouse.io",
                "boards-api.greenhouse.io",
            },
            "lever": {"jobs.lever.co", "api.lever.co"},
            "ashby": {"jobs.ashbyhq.com", "api.ashbyhq.com"},
        }
        if parsed.hostname not in hosts[spec.source]:
            raise HTTPException(
                400,
                "This URL does not match the selected board. For a job page choose url, or enter the company board identifier.",
            )
        if spec.source == "greenhouse" and parts[0] == "embed":
            query = parse_qs(parsed.query).get("for", [""])[0]
        elif parsed.hostname in {
            "boards-api.greenhouse.io",
            "api.lever.co",
            "api.ashbyhq.com",
        }:
            marker = {
                "greenhouse": "boards",
                "lever": "postings",
                "ashby": "job-board",
            }[spec.source]
            index = parts.index(marker) + 1 if marker in parts else len(parts)
            query = parts[index] if index < len(parts) else ""
        else:
            query = parts[0]
    if not re.fullmatch(r"[a-zA-Z0-9_-]{1,128}", query):
        raise HTTPException(400, "Enter the company’s job board slug or board URL.")
    return BOARDS[spec.source].format(query)


def plain(value):
    # Greenhouse escapes the entire HTML fragment. Other APIs send HTML directly.
    value = value or ""
    if "<" not in value and "&lt;" in value:
        value = html.unescape(value)
    return section_text(BeautifulSoup(value, "html.parser"))


def section_text(node):
    # Keep inline emphasis inside its sentence and separate headings and list items.
    for tag in node.find_all(
        [
            "p",
            "div",
            "section",
            "article",
            "h1",
            "h2",
            "h3",
            "h4",
            "h5",
            "h6",
            "li",
            "br",
            "tr",
            "hr",
        ]
    ):
        tag.insert_before("\n")
        tag.insert_after("\n")
    lines = (" ".join(line.split()) for line in node.get_text().splitlines())
    return "\n".join(filter(None, lines))


def lever_description(row):
    blocks = [row.get("descriptionPlain") or plain(row.get("description"))]
    for section in row.get("lists") or []:
        if isinstance(section, dict):
            blocks.extend([plain(section.get("text")), plain(section.get("content"))])
    for key in ("salaryDescription", "additional"):
        blocks.append(row.get(key + "Plain") or plain(row.get(key)))
    return "\n".join(block.strip() for block in blocks if block and block.strip())


def postings(node):
    if isinstance(node, list):
        for child in node:
            yield from postings(child)
    elif isinstance(node, dict):
        if "JobPosting" in str(node.get("@type", "")):
            yield node
        for key in ("@graph", "itemListElement", "item", "mainEntity"):
            yield from postings(node.get(key))


def many(value):
    return value if isinstance(value, list) else [value]


def label(value):
    if isinstance(value, dict):
        return label(value.get("name") or value.get("value"))
    return str(value).strip() if isinstance(value, (str, int)) else ""


def regions(row):
    parts = []
    for loc in many(row.get("jobLocation")):
        address = loc.get("address", loc) if isinstance(loc, dict) else loc
        if isinstance(address, dict):
            parts.extend(
                label(address.get(k))
                for k in ("name", "addressLocality", "addressRegion", "addressCountry")
            )
        else:
            parts.append(label(address))
    parts.append(label(row.get("jobLocationType")))
    allowed = list(
        filter(None, map(label, many(row.get("applicantLocationRequirements"))))
    )
    if allowed:
        parts.append(" / ".join(name + " only" for name in allowed))
    return " · ".join(dict.fromkeys(filter(None, parts)))


def deadline(value):
    value = label(value)
    if not value:
        return "", False
    try:
        if len(value) == 10:
            day = date.fromisoformat(value)
            return day.isoformat(), day < datetime.now(UTC).date()
        stamp = datetime.fromisoformat(value)
        if stamp.tzinfo:
            return stamp.isoformat(), stamp < datetime.now(UTC)
        # A local closing time has no reliable offset. Keep its calendar day.
        return deadline(stamp.date().isoformat())
    except ValueError:
        return "", False


def metadata(row):
    raw_id = row.get("identifier")
    # Schema.org PropertyValue.name commonly identifies the employer.
    identifier = (
        label(raw_id.get("value") if isinstance(raw_id, dict) else raw_id)
        or label(row.get("id"))
        or label(row.get("requisitionId") or row.get("requisition_id"))
    )
    closing, expired = deadline(
        row.get("validThrough")
        or row.get("closingDate")
        or row.get("expiresAt")
        or row.get("application_deadline")
    )
    status = label(row.get("jobStatus") or row.get("status"))
    result = {}
    if identifier:
        result["requisitionId"] = identifier
    if closing:
        result["closingDate"] = closing
    if status:
        result["sourceStatus"] = status
    if expired or status.lower() in {
        "closed",
        "expired",
        "filled",
        "archived",
        "inactive",
    }:
        result["closed"] = True
    return result


def structured_description(row):
    blocks = [plain(label(row.get("description")))]
    for field, heading in (
        ("responsibilities", "Responsibilities"),
        ("qualifications", "Qualifications"),
        ("skills", "Skills"),
        ("experienceRequirements", "Experience requirements"),
        ("educationRequirements", "Education requirements"),
    ):
        lines = [plain(label(item)) for item in many(row.get(field))]
        if any(lines):
            blocks.extend([heading, *lines])
    return "\n".join(filter(None, blocks))


def page_jobs(url, raw):
    soup = BeautifulSoup(raw, "html.parser")
    found = False
    for script in soup.select('script[type="application/ld+json"]'):
        try:
            nodes = json.loads(script.string or "")
        except ValueError:
            continue
        for row in postings(nodes):
            found = True
            yield (
                row.get("title"),
                label(row.get("hiringOrganization")),
                regions(row),
                structured_description(row),
                urljoin(url, label(row.get("url")) or url),
                metadata(row),
            )
    if not found:
        heading = soup.find("h1") or soup.title
        body = soup.find("main") or soup.find("article") or soup.body
        if heading and body:
            yield (
                heading.get_text(strip=True),
                urlsplit(url).hostname,
                "",
                section_text(body),
                url,
                {},
            )


def ashby_location(item):
    location = label(item.get("location"))
    address = (item.get("address") or {}).get("postalAddress") or {}
    parts = [location]
    for key in ("addressLocality", "addressRegion", "addressCountry"):
        value = label(address.get(key))
        if value and value.casefold() not in location.casefold():
            parts.append(value)
    return ", ".join(filter(None, parts))


def v2ex_jobs(raw):
    # Only consume the fixed public Atom feed. Never follow embedded links or load XML entities.
    if re.search(r"<!\s*(?:DOCTYPE|ENTITY)", raw, re.I):
        raise ValueError("Unexpected XML declaration")
    root = ET.fromstring(raw)
    atom = "{http://www.w3.org/2005/Atom}"
    if root.tag != atom + "feed":
        raise ValueError("Expected Atom feed")
    for entry in root.findall(atom + "entry"):
        title = entry.findtext(atom + "title", "").strip()
        links = (a.get("href", "") for a in entry.findall(atom + "link")
                 if a.get("rel", "alternate") == "alternate")
        topic = next((m[1] for url in links
                      if (m := re.fullmatch(r"https://(?:www\.)?v2ex\.com/t/([0-9]+)(?:#reply[0-9]+)?", url))), None)
        if not topic or not title:
            continue
        body = plain(entry.findtext(atom + "content", ""))
        published = entry.findtext(atom + "published", "")[:10]
        # Title hints only. A forum poster need not be the employer.
        places = re.findall(r"北京|上海|广州|深圳|杭州|南京|苏州|成都|武汉|西安|重庆|厦门|长沙|天津|香港|新加坡|日本|东京|远程|混合办公|\b(?:remote|hybrid|APAC|Singapore|Tokyo|Shanghai|Shenzhen|Beijing)\b", title, re.I)
        location = " · ".join(dict.fromkeys(places))
        meta = {"requisitionId": topic}
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", published):
            meta["sourceStatus"] = published
        yield title, "", location, body, "https://www.v2ex.com/t/" + topic, meta


def board_jobs(source, company, raw):
    if source == "v2ex":
        yield from v2ex_jobs(raw)
        return
    data = json.loads(raw)
    if source == "arbeitnow":
        for row in data["data"]:
            link = label(row.get("url"))
            try:
                if public_url(link).hostname not in {
                    "arbeitnow.com",
                    "www.arbeitnow.com",
                }:
                    continue
            except HTTPException:
                continue
            location = label(row.get("location"))
            if row.get("remote") is True and "remote" not in location.lower():
                location = ", ".join(filter(None, [location, "Remote"]))
            meta = metadata(row)
            if slug := label(row.get("slug")):
                meta["requisitionId"] = slug
            yield (
                label(row.get("title")),
                label(row.get("company_name")),
                location,
                plain(row.get("description")),
                link,
                meta,
            )
        return
    for row in data if source == "lever" else data["jobs"]:
        meta = metadata(row)
        if source == "lever":
            categories = row.get("categories") or {}
            location = ", ".join(
                filter(
                    None,
                    map(
                        label,
                        categories.get("allLocations") or [categories.get("location")],
                    ),
                )
            )
            mode = label(row.get("workplaceType"))
            if mode and mode.lower() not in location.lower():
                location = ", ".join(filter(None, [location, mode]))
            yield (
                row.get("text"),
                company,
                location,
                lever_description(row),
                row.get("hostedUrl"),
                meta,
            )
        elif source == "ashby":
            if row.get("isListed", True):
                locations = [
                    ashby_location(row),
                    *(ashby_location(x) for x in row.get("secondaryLocations") or []),
                ]
                location = ", ".join(filter(None, map(label, locations)))
                mode = label(row.get("workplaceType")) or (
                    "Remote" if row.get("isRemote") is True else ""
                )
                if mode and mode.lower() not in location.lower():
                    location = ", ".join(filter(None, [location, mode]))
                yield (
                    row.get("title"),
                    company,
                    location,
                    plain(row.get("descriptionHtml")) or row.get("descriptionPlain"),
                    row.get("jobUrl"),
                    meta,
                )
        else:
            yield (
                row.get("title"),
                row.get("company_name") or company,
                label(row.get("location"))
                or ", ".join(filter(None, map(label, row.get("offices") or []))),
                plain(row.get("content")),
                row.get("absolute_url"),
                meta,
            )


def scan(spec: Scan):
    url = endpoint(spec)
    try:
        raw = fetch(url) if spec.source == "url" else fetch(url, fixed_board=True)
        company = urlsplit(url).path.split("/")[
            -2 if spec.source == "greenhouse" else -1
        ]
        rows = (
            page_jobs(url, raw)
            if spec.source == "url"
            else board_jobs(spec.source, company, raw)
        )
        jobs = {}
        truncated = False
        for title, company, location, jd, link, meta in rows:
            if not title or not link:
                continue
            try:
                public_url(link)
            except HTTPException:
                continue
            platform = urlsplit(url).hostname if spec.source == "url" else spec.source
            identifier = meta.get("requisitionId")
            identity = (
                [platform, identifier]
                if identifier
                else [link, title, company, location, jd]
            )
            key = hashlib.sha256(json.dumps(identity).encode()).hexdigest()[:24]
            previous = jobs.get(key)
            if previous:
                previous["links"] = list(dict.fromkeys([*previous["links"], link]))
                continue
            if len(jobs) >= 500:
                truncated = True
                break
            jobs[key] = dict(
                id=key,
                title=title[:300],
                company=str(company or "")[:200],
                location=str(location or "")[:300],
                jd=(jd or "")[:30000],
                url=link,
                platform=platform,
                sourceUrl=url,
                sources=[url],
                links=[link],
                **meta,
            )
        if spec.source == "url" and not jobs:
            raise HTTPException(
                422, "No readable job found. Paste the description manually."
            )
        return {"jobs": list(jobs.values()), "truncated": truncated}
    except HTTPException:
        raise
    except Exception:  # noqa: BLE001 - keep untrusted upstream details out of API errors
        raise HTTPException(
            502, "Could not read the source. Check the board name or public URL."
        )
