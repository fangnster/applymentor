"""Prevent README links drifting back to unplayable GitHub binary views."""

from pathlib import Path
import re
from urllib.parse import urlsplit

from bs4 import BeautifulSoup
import pytest

ROOT = Path(__file__).resolve().parents[1]


@pytest.mark.parametrize("lang", ["zh", "en"])
def test_readme_destinations_and_media(lang):
    zh = lang == "zh"
    suffix = "-zh" if zh else ""
    text = (ROOT / ("README.zh-CN.md" if zh else "README.md")).read_text()
    links = re.findall(r"\]\(([^)]+)\)", text)
    assert links[0] == f"https://fangnster.github.io/applymentor/?lang={lang}#/demo-recruit/role/inference"
    assert f"public/recruiter-{lang}.png" in links
    assert f"docs/preview{suffix}.png" in links
    assert f"docs/discovery-{lang}.png" in links
    assert f"docs/tour{suffix}.gif" in links
    assert f"https://fangnster.github.io/applymentor/tours/{lang}.html" in links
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
            == urlsplit("https://fangnster.github.io/applymentor/").hostname
        ):
            assert url.path.startswith("/applymentor/")
            path = url.path.removeprefix("/applymentor/")
            if path:
                assert (ROOT / "public" / path).stat().st_size
            else:
                from urllib.parse import parse_qs
                params = parse_qs(url.query)
                assert params.get("lang") == [lang], link
                assert params.get("case", [""])[0] in (("", "developer", "retail") if zh else ("", "tech")), link
                assert url.fragment in (
                    "/demo-recruit", "/demo-recruit/role/inference", "/try",
                    "/demo",
                    "/demo/job/demo0",
                    "/demo/discover",
                    "/examples",
                    "/library",
                    "/community",
                    "/capabilities", "", "/", "/install",
                )
    tours = ROOT / "public/tours"
    page = BeautifulSoup((tours / f"{lang}.html").read_text(), "html.parser")
    assert page.html["lang"].startswith(lang)
    assert page.video.has_attr("controls") and page.video["poster"] == f"{lang}-1.png"
    assert page.video["src"] == page.select_one("a[download]")["href"] == f"{lang}.mp4"
    assert (tours / page.video["src"]).read_bytes() == (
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
    assert page.img["src"] == page.select_one("a[download]")["href"] == "./alipay.png"
    assert (public / "alipay.png").read_bytes().startswith(b"\x89PNG")
    assert not page.select("script, form, iframe")
