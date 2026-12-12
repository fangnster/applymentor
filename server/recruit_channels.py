"""User-initiated recruiter sourcing and account connections on the loopback service."""

import re
from datetime import datetime, timezone
from email.utils import parseaddr
from threading import RLock
from typing import Literal
from urllib.parse import urlencode, urlsplit

import httpx
from bs4 import BeautifulSoup
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field, SecretStr

from . import google_local as oauth

router = APIRouter(prefix="/recruit-tools")
Provider = Literal["brave", "wecom", "whatsapp"]
Source = Literal["hn", "v2ex", "linkedin", "liepin", "gmail", "wecom"]
sessions = {}
lock = RLock()
ALGOLIA = "https://hn.algolia.com/api/v1"
WECOM = "https://qyapi.weixin.qq.com/cgi-bin"
EMAIL = re.compile(r"[\w.%+\-]+@[\w.\-]+\.[a-z]{2,}", re.I)


def upstream(url, *, headers=None, params=None, body=None):
    try:
        r = httpx.request(
            "GET" if body is None else "POST",
            url,
            headers=headers,
            params=params,
            json=body,
            timeout=12,
            follow_redirects=False,
        )
        if (r.status_code == 403 and url.startswith("https://api.github.com/")
                and r.headers.get("x-ratelimit-remaining") == "0"):
            raise HTTPException(429, "GitHub API rate limit · GitHub API 查询额度已用完。")
        if r.status_code == 429:
            raise HTTPException(429, "Rate limited · 渠道限流，请稍后再试。")
        r.raise_for_status()
        data = r.json()
        if not isinstance(data, dict):
            raise ValueError()
        if data.get("errcode"):
            raise HTTPException(
                409,
                f"WeCom error {data['errcode']} · 请核对应用权限、成员范围和可信 IP。",
            )
        return data
    except (httpx.HTTPError, ValueError):
        raise HTTPException(
            502, "Channel unavailable · 请检查网络、账号权限或配额。"
        ) from None


def plain(html):
    return " ".join(BeautifulSoup(html or "", "html.parser").stripped_strings)


def item(name, channel, source, excerpt, date=None):
    return dict(
        name=name[:240],
        channel=channel[:600],
        source=source,
        excerpt=excerpt[:1800],
        date=date,
    )


def hn_people(query):
    threads = upstream(
        ALGOLIA + "/search_by_date",
        params=dict(
            tags="story,author_whoishiring",
            query="Who wants to be hired",
            hitsPerPage=8,
        ),
    )
    ids = [
        str(h["objectID"])
        for h in threads.get("hits", [])
        if str(h.get("objectID", "")).isdigit()
        and "who wants to be hired?" in str(h.get("title", "")).lower()
    ][:3]
    if not ids:
        return []
    tags = "comment,(" + ",".join("story_" + i for i in ids) + ")"
    results = upstream(
        ALGOLIA + "/search", params=dict(query=query, tags=tags, hitsPerPage=30)
    )
    people = []
    for hit in results.get("hits", []):
        if (
            str(hit.get("parent_id")) not in ids
            or not str(hit.get("objectID", "")).isdigit()
        ):
            continue
        excerpt = plain(hit.get("comment_text"))
        author = hit.get("author")
        if not excerpt or not author or author == "[deleted]":
            continue
        # Only an address explicitly labelled in this person's own job-seeking post.
        match = re.search(
            r"(?:e-?mail|邮箱)\s*:\s*(" + EMAIL.pattern + r")", excerpt, re.I
        )
        link = "https://news.ycombinator.com/item?id=" + str(hit["objectID"])
        people.append(
            item(
                author,
                match[1] if match else link,
                link,
                excerpt,
                hit.get("created_at", "")[:10] or None,
            )
        )
        if len(people) == 10:
            break
    return people


def v2ex_people(query):
    feed = upstream("https://www.v2ex.com/feed/cv.json")
    words = query.casefold().split()
    people = []
    for post in feed.get("items", []):
        url = post.get("url", "")
        author = (post.get("author") or {}).get("name")
        title = post.get("title", "")
        if not author or not re.fullmatch(r"https://(?:www\.)?v2ex\.com/t/\d+", url):
            continue
        excerpt = title + " · " + plain(post.get("content_html"))
        if not all(word in excerpt.casefold() for word in words):
            continue
        match = re.search(
            r"(?:e-?mail|邮箱)\s*[:：]\s*(" + EMAIL.pattern + r")", excerpt, re.I
        )
        people.append(
            item(
                author,
                match[1] if match else url,
                url,
                excerpt,
                post.get("date_published", "")[:10] or None,
            )
        )
        if len(people) == 10:
            break
    return people


class Credentials(BaseModel):
    account: str = Field(default="", max_length=180)
    member: str = Field(default="", max_length=180)
    secret: SecretStr = Field(min_length=1, max_length=4096)


def credential(service):
    with lock:
        value = sessions.get(service)
    if not value:
        raise HTTPException(409, "Connect in Channels first · 请先到「渠道连接」配置。")
    return value


def wecom_token(c):
    data = upstream(
        WECOM + "/gettoken",
        params={"corpid": c.account, "corpsecret": c.secret.get_secret_value()},
    )
    if not data.get("access_token"):
        raise HTTPException(409, "WeCom authorization failed · 企业微信授权失败。")
    return data["access_token"]


def external_contacts(c, limit):
    return upstream(
        WECOM + "/externalcontact/batch/get_by_user",
        params={"access_token": wecom_token(c)},
        body={"userid_list": [c.member], "limit": limit},
    )


def templates(c):
    data = upstream(
        "https://graph.facebook.com/v27.0/" + c.account + "/message_templates",
        headers={"Authorization": "Bearer " + c.secret.get_secret_value()},
        params={"fields": "name,status,language,components", "limit": 50},
    )
    return [
        dict(name=row["name"], language=row.get("language", ""), text=comp["text"])
        for row in data.get("data", [])
        if row.get("status") == "APPROVED"
        for comp in row.get("components", [])
        if comp.get("type") == "BODY" and comp.get("text")
    ]


@router.get("/channels")
def status():
    with lock:
        return {
            **{k: k in sessions for k in ("brave", "wecom", "whatsapp")},
            "gmail": bool(oauth.read("recruitmail"))
            and not oauth.read("recruitmail").get("pending", False),
        }


@router.post("/channels/gmail/authorize")
def gmail_auth(request: Request):
    # Only a loopback redirect accepted by the loopback server is used for this flow.
    callback = (
        "http://127.0.0.1:"
        + str(request.url.port or 80)
        + "/api/v1/connections/callback"
    )
    return oauth.begin("recruitmail", callback)


@router.post("/channels/{service}")
def connect(service: Provider, c: Credentials):
    if service == "wecom":
        if not c.account.strip() or not c.member.strip():
            raise HTTPException(422, "Corp ID and member UserID required.")
        external_contacts(c, 1)
    if service == "whatsapp":
        if not c.account.isdigit():
            raise HTTPException(422, "Enter a numeric WhatsApp Business Account ID.")
        templates(c)
    with lock:
        sessions[service] = c
    return status()


@router.delete("/channels/{service}")
def disconnect(service: Literal["gmail", "whatsapp", "wecom", "brave"]):
    if service == "gmail":
        with oauth.lock:
            for key, value in list(oauth.pending.items()):
                if value[1] == "recruitmail":
                    del oauth.pending[key]
            oauth.remove_token("recruitmail")
    else:
        with lock:
            sessions.pop(service, None)
    return status()


@router.get("/whatsapp/templates")
def list_templates():
    return templates(credential("whatsapp"))


class Search(BaseModel):
    source: Source
    query: str = Field(min_length=1, max_length=200)


def indexed_profiles(source, query):
    host, path = (
        ("linkedin.com", "/in/") if source == "linkedin" else ("liepin.com", "/resume/")
    )
    data = upstream(
        "https://api.search.brave.com/res/v1/web/search",
        headers={"X-Subscription-Token": credential("brave").secret.get_secret_value()},
        params={"q": f"site:{host}{path} {query}", "count": 10},
    )
    people = []
    for r in data.get("web", {}).get("results", []):
        url = r.get("url", "")
        u = urlsplit(url)
        if (
            u.scheme != "https"
            or (u.hostname != host and not (u.hostname or "").endswith("." + host))
            or not u.path.startswith(path)
            or not u.path[len(path) :].strip("/")
        ):
            continue
        if len(url) > 2048 or u.username is not None or u.password is not None:
            continue
        excerpt = plain(r.get("description"))
        people.append(item(plain(r.get("title")) or u.path, url, url, excerpt))
    return people


def gmail_people(query):
    fetch = lambda path: oauth.google("recruitmail", "GET", path, None)
    if not oauth.read("recruitmail"):
        raise HTTPException(
            409, "Authorize recruiter Gmail in Channels · 请先单独授权猎头邮箱。"
        )
    matches = fetch("messages?" + urlencode({"q": query, "maxResults": 10}))
    people = []
    for m in matches.get("messages", [])[:10]:
        mid = m.get("id", "")
        if not re.fullmatch("[a-zA-Z0-9_-]+", mid):
            continue
        data = fetch(
            "messages/"
            + mid
            + "?format=metadata&metadataHeaders=From&metadataHeaders=Subject"
        )
        headers = {
            h["name"].lower(): h["value"]
            for h in data.get("payload", {}).get("headers", [])
        }
        name, address = parseaddr(headers.get("from", ""))
        if address:
            date = (
                datetime.fromtimestamp(int(data["internalDate"]) / 1000, timezone.utc)
                .date()
                .isoformat()
                if data.get("internalDate")
                else None
            )
            people.append(
                item(
                    name or address,
                    address,
                    "Gmail · " + mid,
                    headers.get("subject", ""),
                    date,
                )
            )
    return people


@router.post("/search")
def search(body: Search):
    q = body.query.strip()
    if not q:
        raise HTTPException(422, "Enter search terms · 请填写关键词。")
    if body.source == "hn":
        return hn_people(q)
    if body.source == "v2ex":
        return v2ex_people(q)
    if body.source == "gmail":
        return gmail_people(q)
    if body.source == "wecom":
        data = external_contacts(credential("wecom"), 100)
        rows = []
        for row in data.get("external_contact_list", []):
            ext = row.get("external_contact", {})
            follow = row.get("follow_info", {})
            text = " · ".join(
                filter(
                    None,
                    [
                        ext.get("position"),
                        ext.get("corp_name"),
                        follow.get("remark"),
                        follow.get("description"),
                    ],
                )
            )
            if (
                ext.get("name")
                and q.casefold() in (ext["name"] + " " + text).casefold()
            ):
                rows.append(
                    item(
                        ext["name"],
                        "WeCom · " + ext.get("external_userid", ""),
                        "WeCom · " + ext.get("external_userid", ""),
                        text,
                    )
                )
        return rows[:10]
    return indexed_profiles(body.source, q)
