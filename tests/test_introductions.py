"""Prevent README links drifting back to unplayable GitHub binary views."""

import gzip
import json
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET

from bs4 import BeautifulSoup
import pytest

ROOT = Path(__file__).resolve().parents[1]


def test_community_documentation_stays_local_and_navigable():
    guides = [*ROOT.glob("*.md"), *(ROOT / "docs").glob("*.md")]
    templates = (ROOT / ".github/ISSUE_TEMPLATE").glob("*.md")
    for doc in [*guides, *templates, ROOT / "feedback/README.md"]:
        text = doc.read_text()
        assert ".pages.dev/" not in text and "github.io/applymentor" not in text, doc
        for link in re.findall(r"\]\(([^)\n]+)\)", text):
            prefix = "https://github.com/fangnster/applymentor/blob/main/"
            if link.startswith(prefix):
                url = urlsplit(link[len(prefix):])
                base = ROOT
            else:
                url = urlsplit(link)
                base = doc.parent
            if url.scheme or url.netloc:
                continue
            dest = (base / unquote(url.path)).resolve() if url.path else doc
            assert dest.is_relative_to(ROOT) and dest.exists(), (doc, link)
            if url.fragment and dest.suffix == ".md":
                headings = re.findall(r"^#+ +(.+)$", dest.read_text(), re.M)
                anchors = {re.sub(r"[^\w -]", "", h.lower()).replace(" ", "-") for h in headings}
                assert unquote(url.fragment) in anchors, (doc, link)


@pytest.mark.parametrize("lang", ["zh", "en"])
def test_shared_examples_have_their_own_language_and_anchors(lang):
    suffix = ".zh-CN" if lang == "zh" else ""
    guide = (ROOT / f"docs/feedback{suffix}.md").read_text()
    practice = (ROOT / f"docs/first-application{suffix}.md").read_text()
    assert '<a name="inference"></a>' in guide
    assert f"?lang={lang}#/demo-recruit/role/inference" in guide
    assert '<a name="retry"></a>' in practice
    case = "developer" if lang == "zh" else "tech"
    assert f"?lang={lang}&case={case}&exercise=retry#/demo/job/demo0" in practice
    topics = {"remote", "headcount", "rag", "gpu", "data", "exercise", "repo"}
    assert set(re.findall(r'name="question-(\w+)"', guide)) == topics


@pytest.mark.parametrize("lang", ["zh", "en"])
def test_readme_destinations_and_media(lang):
    zh = lang == "zh"
    suffix = "-zh" if zh else ""
    text = (ROOT / ("README.zh-CN.md" if zh else "README.md")).read_text()
    links = re.findall(r"\]\(([^)]+)\)", text)
    language = ".zh-CN" if zh else ""
    setup = "docs/setup.zh-CN.md" if zh else "docs/local.md"
    assert text.startswith("# 千里策社区版" if zh else "# ApplyMentor Community Edition")
    assert ("README.md" if zh else "README.zh-CN.md") in links
    assert {"LICENSE", setup, "https://github.com/fangnster/applymentor/archive/refs/heads/main.zip"} <= set(links)
    for script in ["ApplyMentor.cmd", "ApplyMentor.command", "start.sh"]:
        assert script in text and (ROOT / script).is_file()
    origin = f"http://127.0.0.1:8765/?lang={lang}"
    assert origin in text and origin in (ROOT / setup).read_text()
    for guide in ["seeker", "first-application", "field-notes", "feedback"]:
        path = f"docs/{guide}{language}.md"
        assert path in links
        article = (ROOT / path).read_text()
        if guide == "seeker":
            assert origin + "#/web-seeker" in article
            assert ("粘贴职位" if zh else "Add a posting") in article
        if guide == "field-notes":
            assert ("../README.zh-CN.md#找人才" if zh else "../README.md#find-talent") in article
    for side in ("recruit", "seeker"):
        assert origin + "#/web-" + side in (ROOT / "docs/launch.md").read_text()
    assert f"public/recruiter-{lang}.png" in links
    assert f"docs/preview{suffix}.png" in links
    assert f"docs/discovery-{lang}.png" in links
    for screen in ("practice", "sourcing", "projects"):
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
        else:
            assert url.scheme == "https" and url.netloc == "github.com", link
            assert url.path.split("/")[1:3] == ["fangnster", "applymentor"], link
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
def test_sponsorship_only_offers_alipay(lang):
    public = ROOT / "public"
    page = BeautifulSoup((public / f"support-{lang}.html").read_text(), "html.parser")
    assert [s.get("id") for s in page.select("section")] == ["alipay"]
    assert page.select_one("#alipay h2").text == ("支付宝" if lang == "zh" else "Alipay")
    assert [a["href"] for a in page.select("main a")] == ["./alipay.png"]
    assert (public / page.select_one('link[rel="stylesheet"]')["href"]).is_file()
    assert not page.select('a[href$=".pdf"], object, embed, meta[property="og:image"]')
    base = "https://github.com/fangnster/applymentor/blob/main/docs/funding.md"
    funding = (ROOT / ".github/FUNDING.yml").read_text()
    assert funding.splitlines() == ["custom:", f'  - "{base}"']
    assert json.loads((ROOT / "src/funding.json").read_text()) == [{"name": "Support", "url": base}]
    readme = (ROOT / ("README.zh-CN.md" if lang == "zh" else "README.md")).read_text()
    anchor = "支付宝" if lang == "zh" else "alipay"
    assert f"(docs/funding.md#{anchor})" in readme
    article = (ROOT / "docs/funding.md").read_text()
    assert article.count("](../public/alipay.png)") == 2
    assert f"## {anchor}" in article.lower()
    assert not re.search(r"/checkout/|4\.99|#preview|review-card-preview", readme + str(page))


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
    walkthrough = (ROOT / "docs/launch.md").read_text()
    assert f"http://127.0.0.1:8765/?lang={lang}#/web-recruit" in walkthrough
    assert url + name[:-5] not in walkthrough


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
