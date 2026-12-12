"""Discover technical work by topic, or look up papers attributed to a named author."""
import re
from typing import Literal
from xml.etree import ElementTree as ET

import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from .recruit_channels import plain, upstream

router = APIRouter(prefix="/recruit-tools")


class ArtifactSearch(BaseModel):
    kind: Literal["paper", "pr"]
    keywords: str = Field(max_length=160)
    author: str = Field(default="", max_length=240)
    repository: str = Field(default="", max_length=160)


def words(value):
    return re.findall(r"[\w.+-]+", value, re.UNICODE)


def papers(query):
    terms = words(query.keywords)[:8]
    parts = [f'(ti:"{term}" OR abs:"{term}")' for term in terms]
    if query.author.strip():
        author = " ".join(words(query.author))
        if not author:
            raise HTTPException(422, "Enter an author name · 请填写作者姓名。")
        parts.insert(0, f'au:"{author}"')
    if not parts:
        raise HTTPException(422, "Enter a topic or author · 请填写主题词或作者。")
    try:
        resp = httpx.get("https://export.arxiv.org/api/query", params={
            "search_query": " AND ".join(parts), "max_results": 8, "sortBy": "relevance",
        }, timeout=18)
        if resp.status_code == 429:
            raise HTTPException(429, "arXiv rate limit · 请稍后再试。")
        resp.raise_for_status()
        feed = ET.fromstring(resp.content)
    except (httpx.HTTPError, ET.ParseError):
        raise HTTPException(502, "arXiv unavailable · 暂时无法访问 arXiv。") from None
    rows = []
    for entry in feed.findall("{*}entry"):
        match = re.fullmatch(r"https?://arxiv\.org/abs/([\w./-]+)", entry.findtext("{*}id", ""))
        if not match:
            continue
        authors = [a.text.strip() for a in entry.findall("{*}author/{*}name") if a.text and a.text.strip()]
        if authors:
            rows.append(dict(source="https://arxiv.org/abs/" + re.sub(r"v\d+$", "", match[1]),
                             title=" ".join(entry.findtext("{*}title", "").split()),
                             excerpt=" ".join(entry.findtext("{*}summary", "").split())[:1400],
                             date=entry.findtext("{*}published", "")[:10] or None, authors=authors))
    return rows


def pr_excerpt(body):
    # Omit template comments, screenshots and pasted terminal logs from the preview.
    body = re.sub(r"<!--.*?(?:-->|$)|```.*?(?:```|$)", " ", (body or "")[:50000], flags=re.S)
    body = re.sub(r"!\[[^\]]*\]\([^)]*\)", " ", body)
    return " ".join(plain(body).split())[:1400]


@router.post("/artifacts")
def artifacts(query: ArtifactSearch):
    if query.kind == "paper":
        return papers(query)
    repo = query.repository.strip()
    if not re.fullmatch(r"[a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+", repo):
        raise HTTPException(422, "Use owner/repository · 请填写 GitHub 仓库，如 vllm-project/vllm。")
    terms = " ".join(words(query.keywords)[:8])
    if not terms:
        raise HTTPException(422, "Enter keywords · 请填写关键词。")
    data = upstream("https://api.github.com/search/issues", params={
        "q": f"repo:{repo} is:pr is:merged in:title {terms}", "per_page": 8,
    })
    rows = []
    for pr in data.get("items", []):
        user = pr.get("user") or {}
        if user.get("type") != "User" or not user.get("login") or not pr.get("number"):
            continue
        rows.append(dict(source=f"https://github.com/{repo}/pull/{int(pr['number'])}",
                         title=pr.get("title", ""), excerpt=pr_excerpt(pr.get("body")), authors=[user["login"]],
                         date=(pr.get("pull_request", {}).get("merged_at") or pr.get("closed_at") or "")[:10] or None))
    return rows


@router.get("/github-profile/{login}")
def github_profile(login: str):
    if not re.fullmatch(r"[A-Za-z0-9-]{1,39}", login):
        raise HTTPException(422, "Invalid GitHub login")
    data = upstream("https://api.github.com/users/" + login)
    if data.get("type") != "User" or str(data.get("login", "")).lower() != login.lower():
        raise HTTPException(404, "No public user profile · 未找到公开个人资料")
    try:
        response = httpx.get(f"https://api.github.com/users/{login}/social_accounts", timeout=12)
        response.raise_for_status()
        accounts = response.json()
    except (httpx.HTTPError, ValueError):
        accounts = []
    urls = [data.get("blog") or ""] + [
        a.get("url", "") for a in accounts if isinstance(a, dict)
    ]
    linkedin = next((u for u in urls if re.fullmatch(
        r"https://(?:[a-z]{2,3}\.)?linkedin\.com/in/[^/?#\s]+/?", u, re.I)), "")
    return {"name": data.get("name") or login, "location": data.get("location") or "",
            "company": data.get("company") or "", "url": f"https://github.com/{login}", "linkedin": linkedin}
