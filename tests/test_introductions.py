"""Prevent README links drifting back to unplayable GitHub binary views."""

import gzip
import json
from pathlib import Path
import re
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

from bs4 import BeautifulSoup
import pytest

ROOT = Path(__file__).resolve().parents[1]


@pytest.mark.parametrize("lang", ["zh", "en"])
def test_readme_destinations_and_media(lang):
    zh = lang == "zh"
    suffix = "-zh" if zh else ""
    text = (ROOT / ("README.zh-CN.md" if zh else "README.md")).read_text()
    links = re.findall(r"\]\(([^)]+)\)", text)
    main = "https://applymentor-web.pages.dev/"
    alternate = "https://fangnster.github.io/applymentor/"
    home = main + f"?lang={lang}&utm_source=github"
    assert home in links
    web = main + "jobs?utm_source=github" if zh else home + "#/web-seeker"
    for side, topic in [('recruit', 'recruiting'), ('seeker', 'job-search')]:
        assert main + f"{topic}-{lang}?utm_source=github" in links
        route = "recruit" if side == "recruit" else "jobs"
        assert (main + route + "?utm_source=github" if zh else home + "#/web-" + side) in links
        assert (alternate + route + ".html?utm_source=github" if zh else alternate + "?lang=en&utm_source=github#/web-" + side) in links
    standalone = main + f"ApplyMentor.html?lang={lang}"
    assert standalone not in links
    assert f"https://applymentor-web.pages.dev/?lang={lang}#/install" in links
    guide = "docs/seeker.zh-CN.md" if zh else "docs/seeker.md"
    assert guide in links
    notes = "docs/field-notes.zh-CN.md" if zh else "docs/field-notes.md"
    assert notes in links
    for side in ("seeker", "recruiter"):
        destination = f"https://applymentor-web.pages.dev/?lang={lang}#/community/{side}"
        assert destination in links
        assert f"]({destination})" in (ROOT / notes).read_text()
    guide_text = (ROOT / guide).read_text()
    assert f"]({web})" in guide_text and standalone not in guide_text
    assert ("粘贴职位" if zh else "Add a posting") in guide_text
    assert f"public/recruiter-{lang}.png" in links
    assert f"docs/preview{suffix}.png" in links
    assert f"docs/discovery-{lang}.png" in links
    for screen in ("practice", "sourcing"):
        assert f"docs/{screen}-{lang}.png" in links
    assert not any("/tours/" in link or "#/demo" in link or link.endswith(".gif") for link in links)
    assert "0.3.0-preview.8" not in text
    for link in links:
        url = urlsplit(link)
        assert url.hostname != "127.0.0.1"
        if not url.scheme:
            assert not url.path.endswith((".mp4", ".docx", ".pdf"))
            if url.path:
                assert (ROOT / url.path).is_file()
            else:
                assert url.fragment in {heading.lower().replace(" ", "-") for heading in re.findall(r"^## (.+)$", text, re.M)}
        elif (
            url.hostname
            == urlsplit("https://applymentor-web.pages.dev/").hostname
        ):
            assert url.path.startswith("/")
            path = url.path.lstrip("/")
            if path and "." not in path:
                path += ".html"
            if path == "ApplyMentor.html":
                assert url.query == "lang=" + lang
                assert (ROOT / "dist" / path).stat().st_size
            elif path in ("jobs.html", "recruit.html"):
                assert zh and url.query == "utm_source=github"
                assert (ROOT / "dist" / path).stat().st_size
            elif path in (f"recruiting-{lang}.html", f"job-search-{lang}.html"):
                assert url.query == "utm_source=github"
                assert (ROOT / "dist" / path).stat().st_size
            elif path:
                assert (ROOT / "public" / path).stat().st_size
            else:
                from urllib.parse import parse_qs
                params = parse_qs(url.query)
                assert params.get("lang") == [lang], link
                assert params.get("case", [""])[0] in (("", "developer", "retail") if zh else ("", "tech")), link
                assert url.fragment in (
                    "/web-recruit", "/web-seeker", "/demo-recruit", "/demo-recruit/role/inference", "/try",
                    "/demo",
                    "/demo/job/demo0",
                    "/demo/discover",
                    "/examples",
                    "/library",
                    "/community", "/community/seeker", "/community/recruiter",
                    "/capabilities", "", "/", "/install",
                )
    tours = ROOT / "public/tours"
    page = BeautifulSoup((tours / f"{lang}.html").read_text(), "html.parser")
    assert page.html["lang"].startswith(lang)
    assert page.video.has_attr("controls") and page.video["poster"] == f"{lang}-1.png"
    assert page.video["src"] == page.select_one("a[download]")["href"] == f"{lang}.mp4"
    assert (ROOT / "dist/tours" / page.video["src"]).read_bytes() == (
        ROOT / f"docs/demo{suffix}.mp4"
    ).read_bytes()
    assert [img["src"] for img in page.find_all("img")] == [
        f"{lang}-{i}.png" for i in range(1, 8)
    ]
    for img in page.find_all("img"):
        assert (tours / img["src"]).stat().st_size > 0
    for link in links:
        if link.startswith("docs/preview") or link.startswith("docs/tour"):
            assert f"{suffix}." in link and ("-zh." in link) == zh


@pytest.mark.parametrize("lang,other", [("en", "zh"), ("zh", "en")])
def test_support_page_language_and_download(lang, other):
    public = ROOT / "public"
    page = BeautifulSoup((public / f"support-{lang}.html").read_text(), "html.parser")
    assert page.html["lang"].split("-")[0] == lang
    links = {a["href"] for a in page.select("nav a")}
    assert {f"./?lang={lang}", f"./support-{other}.html"} <= links
    assert page.select_one("img.qr")["src"] == page.select_one("a[download]")["href"] == "./alipay.png"
    assert (public / "alipay.png").read_bytes().startswith(b"\x89PNG")
    assert not page.select("script, form, iframe")


@pytest.mark.parametrize("lang", ["en", "zh"])
def test_sponsorship_preview_is_local_and_bilingual(lang):
    zh = lang == "zh"
    public = ROOT / "public"
    page = BeautifulSoup((public / f"support-{lang}.html").read_text(), "html.parser")
    preview = page.select_one("#preview")
    image = preview.select_one("figure img")
    assert image["src"] == "./review-card-preview.png"
    assert image["alt"] and all(link["href"] == image["src"] for link in preview.select("figure a"))
    assert (public / image["src"]).read_bytes().startswith(b"\x89PNG")
    assert (public / page.select_one('link[rel="stylesheet"]')["href"]).is_file()
    gift = "感谢礼" if zh else "thank-you"
    assert gift in preview.get_text().lower()
    assert not page.select('a[href$=".pdf"], object, embed')
    url = f"https://applymentor-web.pages.dev/support-{lang}"
    assert url in (ROOT / ".github/FUNDING.yml").read_text()
    readme = (ROOT / ("README.zh-CN.md" if zh else "README.md")).read_text()
    post = "https://www.patreon.com/checkout/applymentor?pvid=6272707"
    link = preview.select_one("a#patreon")
    assert link["href"] == post and link["target"] == "_blank"
    assert {"noopener", "noreferrer"} <= set(link["rel"])
    assert "US$4.99" in link.text and "iOS" in preview.get_text()
    assert page.select_one("#alipay img.qr") and page.select_one('a[href="#alipay"]')
    assert page.select_one('a[href="#exercise"]') and page.select_one("#exercise img")
    assert ("登录或注册" if zh else "Sign in or register") in preview.get_text()
    assert page.select_one('meta[property="og:image"]')["content"] == "https://applymentor-web.pages.dev/support-cover.png"
    assert (public / "support-cover.png").is_file()
    assert post in (ROOT / ".github/FUNDING.yml").read_text()
    assert readme.count(post) == 1 and url + "#alipay" in readme
    assert not re.search("海外赞助开放后|When international sponsorship opens", readme + page.get_text())
    assert gift in readme.lower() and url + "#preview" in readme
    assert 'src="public/review-card-preview.png"' in readme


@pytest.mark.parametrize("lang", ["en", "zh"])
def test_share_card_matches_recruiter_entry(lang):
    url = "https://applymentor-web.pages.dev/"
    name = f"recruit-{lang}.html"
    page = BeautifulSoup((ROOT / "public" / name).read_text(), "html.parser")
    assert page.html["lang"].split("-")[0] == lang
    assert page.select_one('meta[property="og:locale"]')["content"].startswith(lang)
    assert page.select_one('meta[property="og:url"]')["content"] == url + name[:-5]
    assert page.select_one('link[rel="canonical"]')["href"] == url + name[:-5]
    for attr, value in (("title", page.title.text), ("description", page.select_one('meta[name="description"]')["content"]), ("image", url + f"recruiter-{lang}.png")):
        assert page.select_one(f'meta[property="og:{attr}"]')["content"] == value
        assert page.select_one(f'meta[name="twitter:{attr}"]')["content"] == value
    assert bool(re.search("[一-鿿]", page.title.text)) == (lang == "zh")
    assert page.a["href"] == f"./?lang={lang}#/web-recruit"
    assert url + name[:-5] in (ROOT / "docs/launch.md").read_text()


def test_public_guide_discovery_and_visible_answers():
    dist = ROOT / "dist"
    base = "https://applymentor-web.pages.dev/"
    home = BeautifulSoup((dist / "index.html").read_text(), "html.parser")
    assert home.select_one('link[rel="canonical"]')["href"] == base
    assert home.select_one('#startup [role="progressbar"]')
    assert not home.select('head link[rel="stylesheet"]')
    for file, role in [("ApplyMentor.html", "web-seeker"), ("ApplyMentor-Recruiter.html", "web-recruit")]:
        bookmark = (dist / file).read_text()
        assert "location.replace" in bookmark and "#/" + role in bookmark and len(bookmark)<1500
    worker = (dist / "sw.js").read_text()
    assert "WebSeeker-" in worker and "Recruiter-" in worker
    assert worker.index("Keeping the previous offline version") < worker.index("await self.skipWaiting()")
    product = json.loads(home.select_one('script[type="application/ld+json"]').string)
    assert product["@id"] == base + "#software"
    sitemap = ET.parse(dist / "sitemap.xml")
    urls = {node.text for node in sitemap.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc")}
    index = (dist / "llms.txt").read_text()
    expected = {base}
    for role in ("recruiting", "job-search"):
        for lang, tag in (("zh", "zh-CN"), ("en", "en")):
            name = f"{role}-{lang}.html"
            url = base + name[:-5]
            expected.add(url)
            assert url in index and home.find("a", href="./" + name)
            page = BeautifulSoup((dist / name).read_text(), "html.parser")
            assert page.html["lang"] == tag
            assert page.select_one('link[rel="canonical"]')["href"] == url
            assert page.select_one('meta[property="og:url"]')["content"] == url
            assert {a["hreflang"]: a["href"] for a in page.select('link[rel="alternate"]')} == {
                "zh-CN": base + role + "-zh",
                "en": base + role + "-en",
                "x-default": base + role + "-en",
            }
            for element in page.select('[href^="./"], img'):
                path = urlsplit(element.get("src") or element["href"]).path
                if path != "./":
                    assert (dist / path).is_file(), path
            data = json.loads(page.select_one('script[type="application/ld+json"]').string)
            assert data["about"]["@id"] == product["@id"]
            assert data["inLanguage"] == tag
            assert data["description"] == page.select_one(".intro p").get_text()
            assert len(data["hasPart"]) == len(page.select("article section")) >= 4
            for question in data["hasPart"]:
                section = page.find("section", id=urlsplit(question["url"]).fragment)
                assert question["url"] == url + section.a["href"]
                assert section.h2.get_text() == question["name"]
                assert section.p.get_text() == question["acceptedAnswer"]["text"]
    assert urls == expected

@pytest.mark.parametrize("chunk", ["WebSeeker", "Recruiter"])
def test_cold_start_transfer_budget(chunk):
    """Keep the shell and a usable workspace below 110 KiB compressed."""
    dist = ROOT / "dist"
    files = [dist / "index.html"]
    for pattern in ("index-*.js", chunk + "-*.js", chunk + "-*.css"):
        (asset,) = (dist / "assets").glob(pattern)
        files.append(asset)
    sizes = {path.name: len(gzip.compress(path.read_bytes())) for path in files}
    assert sum(sizes.values()) < 110 * 1024, sizes


@pytest.mark.parametrize("page", ["index", "jobs", "recruit", "recruit-en"])
def test_built_channels_on_entry_and_failover(page):
    labels = json.loads((ROOT / "analytics/channels.json").read_text())
    html = (ROOT / "dist" / f"{page}.html").read_text()
    assert "/* public-campaigns */" not in html
    # The inline loader must work even when the application cannot load.
    allowed = json.dumps(list(labels), separators=(",", ":"))
    assert re.search(re.escape(allowed) + r"\.includes\([\w$]+\[0\]\.toLowerCase\(\)\)", html)
    if page != "index":
        assert allowed + ".includes(source)" in html


def test_job_chat_metadata_and_preloads():
    dist = ROOT / "dist"
    html = (dist / "jobs.html").read_text()
    page = BeautifulSoup(html, "html.parser")
    assert page.html["lang"] == "zh-CN"
    assert page.title.text == "千里策 · 求职助手"
    assert 'recruiter-en.png' not in html
    assert page.select_one('meta[property="og:description"]')["content"] == page.select_one('meta[name="description"]')["content"]
    image = page.select_one('meta[property="og:image"]')["content"]
    assert image.endswith("/jobs-zh.png")
    assert (dist / "jobs-zh.png").read_bytes()[:4] == b"\x89PNG"
    fallback = page.select_one("template#standard-entry")
    preloads = [e['href'] for e in fallback.select('link[rel="modulepreload"]')]
    assert fallback.select_one('script[type="module"]')["src"] in preloads
    assert any('/WebSeeker-' in p for p in preloads)
    assert all((dist / path).is_file() and 'Recruiter-' not in path for path in preloads)
    assert "jobs.html" in (dist / "sw.js").read_text()


@pytest.mark.parametrize("lang,slug", [("zh", "recruit"), ("en", "recruit-en")])
def test_recruiting_share_entry(lang, slug):
    dist = ROOT / "dist"
    html = (dist / (slug + ".html")).read_text()
    page = BeautifulSoup(html, "html.parser")
    assert page.html["lang"] == ("zh-CN" if lang == "zh" else "en")
    assert page.title.text == page.select_one('meta[property="og:title"]')["content"]
    assert page.select_one('meta[property="og:url"]')["content"] == "https://applymentor-web.pages.dev/" + slug
    card = f"recruit-card-{lang}.png"
    assert page.select_one('meta[property="og:image"]')["content"] == "https://applymentor-web.pages.dev/" + card
    assert (dist / card).read_bytes()[16:24] == bytes.fromhex("000004b000000276")
    assert page.select_one('meta[name="twitter:card"]')["content"] == "summary_large_image"
    fallback = page.select_one("template#standard-entry")
    preloads = [e["href"] for e in fallback.select('link[rel="modulepreload"]')]
    assert fallback.select_one('script[type="module"]')["src"] in preloads
    assert any('/Recruiter-' in p for p in preloads)
    assert all((dist / p).is_file() and 'WebSeeker-' not in p for p in preloads)
    assert slug + ".html" in (dist / "sw.js").read_text()
    assert "location.replace(" not in html
