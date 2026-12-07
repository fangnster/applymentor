import re
from io import BytesIO
from pathlib import Path
from typing import Literal
from zipfile import ZipFile

from docx import Document
from threading import Lock
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, RGBColor, Mm
from reportlab.lib.colors import HexColor
from fastapi import HTTPException, Response, UploadFile
from pydantic import BaseModel, Field
from pypdf import PdfReader
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

FONT = "ResumeSC"
pdfmetrics.registerFont(
    TTFont(FONT, str(Path(__file__).parent / "fonts" / "regular.ttf"))
)
# ReportLab keeps per-document subset state on its registered font.
_pdf_lock = Lock()


def read_file(file: UploadFile):
    data = file.file.read(10_000_001)
    if len(data) > 10_000_000:
        raise HTTPException(413, "Maximum document size is 10 MB.")
    ext = Path(file.filename or "").suffix.lower()
    try:
        if ext in (".txt", ".md"):
            text = data.decode("utf-8-sig")
        elif ext == ".pdf":
            pdf = PdfReader(BytesIO(data))
            if len(pdf.pages) > 100:
                raise HTTPException(413, "Maximum PDF length is 100 pages.")
            text = "\n".join(page.extract_text() or "" for page in pdf.pages)
        elif ext == ".docx":
            with ZipFile(BytesIO(data)) as archive:
                if sum(i.file_size for i in archive.infolist()) > 40_000_000:
                    raise HTTPException(413, "Expanded document exceeds 40 MB.")
            doc = Document(BytesIO(data))
            text = "\n".join(
                block.text
                if hasattr(block, "text")
                else "\n".join(
                    " | ".join(c.text for c in row.cells) for row in block.rows
                )
                for block in doc.iter_inner_content()
            )
        else:
            raise HTTPException(415, "Choose PDF, DOCX, UTF-8 TXT or Markdown.")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            422,
            "Cannot read this document. Check its format and remove password protection.",
        )
    if not text.strip() or "\x00" in text:
        raise HTTPException(422, "No readable text. For scanned pages, run OCR first.")
    return {"text": text.strip()}


class Export(BaseModel):
    text: str = Field(min_length=1, max_length=250000)
    format: Literal["pdf", "docx"]
    resume: bool = False


def layout(text, resume):
    headings = {
        "selected work",
        "experience",
        "work experience",
        "professional experience",
        "education",
        "skills",
        "technical skills",
        "projects",
        "summary",
        "certifications",
        "代表经历",
        "工作经历",
        "教育经历",
        "教育背景",
        "专业技能",
        "技能",
        "项目经历",
        "个人简介",
        "个人优势",
        "核心能力",
        "实习经历",
        "工作经验",
        "项目经验",
        "专业证书",
        "荣誉奖项",
        "校园经历",
        "语言能力",
        "自我评价",
        "技能特长",
        "个人总结",
        "职业概述",
        "培训经历",
        "awards",
        "languages",
        "internships",
        "professional summary",
        "selected projects",
        "core skills",
        "profile",
    }
    chinese = any("\u4e00" <= c <= "\u9fff" for c in text)
    first = True
    gap = False
    for line in text.expandtabs().splitlines():
        if not line.strip():
            gap = True
            continue
        key = line.strip().lower().rstrip(":：")
        section = resume and key in headings
        target = resume and key.startswith(
            ("target role ·", "目标职位 ·", "求职意向", "目标岗位", "target role:")
        )
        bullet = resume and line.lstrip().startswith(("- ", "• "))
        kind = (
            "section"
            if section
            else "target"
            if target
            else "name"
            if resume and first and not bullet and len(line) < 90
            else "bullet"
            if bullet
            else "body"
        )
        if (
            resume
            and kind == "body"
            and "    " in line.strip()
            and re.search(r"(?:19|20)\d{2}", line)
            and len(line) < 120
        ):
            kind = "entry"
        size = {"name": 23, "section": 14, "target": 12}.get(
            kind, 12 if chinese and resume else 11
        )
        color = "214878" if kind in ("section", "target") else "182331"
        before = 0 if first else 17 if section else 9 if gap else 5
        yield line, kind, size, color, before
        first = gap = False


def word_file(text, out, resume):
    doc = Document()
    section = doc.sections[0]
    section.page_width = Mm(210)
    section.page_height = Mm(297)
    section.left_margin = section.right_margin = Mm(19)
    section.top_margin = section.bottom_margin = Mm(18)
    for line, kind, size, color, before in layout(text, resume):
        para = doc.add_paragraph(style="Heading 1" if kind == "section" else "Normal")
        fmt = para.paragraph_format
        fmt.keep_with_next = kind in ("name", "section", "target", "entry")
        fmt.widow_control = True
        fmt.space_before = Pt(before)
        fmt.space_after = Pt(0)
        fmt.line_spacing = Pt(size * 1.52)
        if kind == "section":
            fmt.space_after = Pt(5)
            borders = OxmlElement("w:pBdr")
            edge = OxmlElement("w:bottom")
            for key, value in {
                "val": "single",
                "sz": "5",
                "space": "3",
                "color": "BCD0DC",
            }.items():
                edge.set(qn("w:" + key), value)
            borders.append(edge)
            props = para._p.get_or_add_pPr()
            props.insert_element_before(borders, "w:spacing", "w:ind", "w:jc")
        if kind == "bullet":
            fmt.left_indent = Pt(12)
            fmt.first_line_indent = Pt(-12)
        run = para.add_run(line)
        run.font.name = "Arial"
        # Give East Asian text its own font. Readers can substitute a local CJK face.
        run._element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
        run.font.size = Pt(size)
        run.font.bold = kind in ("name", "section", "entry")
        run.font.color.rgb = RGBColor.from_string(color)
    doc.core_properties.author = ""
    doc.core_properties.last_modified_by = ""
    doc.save(out)


def wrapped(line, size, bullet, width):
    # Measure once per character. Keep Latin words together where possible
    # and avoid starting Chinese lines with closing punctuation.
    widths = [pdfmetrics.stringWidth(c, FONT, size) for c in line]
    start = 0
    while start < len(line):
        indent = 12 if start and bullet else 0
        end = start
        used = 0
        while end < len(line) and used + widths[end] <= width - indent:
            used += widths[end]
            end += 1
        if end < len(line):
            if line[end].isascii() and line[end].isalnum():
                split = end
                while (
                    split > start
                    and line[split - 1].isascii()
                    and line[split - 1].isalnum()
                ):
                    split -= 1
                if split > start:
                    end = split
            while end > start + 1 and (
                line[end] in "，。、；：？！）》】”’％" or line[end - 1] in "（《【“‘"
            ):
                end -= 1
        end = max(start + 1, end)
        yield line[start:end].rstrip(), indent
        start = end
        while start < len(line) and line[start] == " ":
            start += 1


def pdf_file(text, out, resume=False):
    text = text.replace("\ufeff", "").replace("\u200b", "").replace("\ufe0f", "")
    widths = pdfmetrics.getFont(FONT).face.charToGlyph
    missing = sorted(
        ord(c)
        for c in set(text)
        if not c.isspace() and (ord(c) > 65535 or not widths.get(ord(c)))
    )
    if missing:
        codes = ", ".join(f"U+{n:04X}" for n in missing[:6])
        raise HTTPException(
            422,
            f"PDF 缺少字形（{codes}）。请替换这些字符或导出 Word。 "
            "Replace unsupported characters or export DOCX.",
        )
    if not text.strip():
        raise HTTPException(422, "请先填写正文。 Enter text before exporting.")
    width, height = A4
    canvas = Canvas(out, pagesize=A4, initialFontName=FONT)
    canvas.setTitle("Resume" if resume else "Application")
    canvas.setAuthor("")
    y = height - 51
    for line, kind, size, color, before in layout(text, resume):
        rows = list(wrapped(line, size, kind == "bullet", width - 108))
        leading = size * 1.53
        keep = (
            len(rows)
            if kind in ("name", "section", "target", "entry")
            else min(2, len(rows))
        )
        reserve = 33 if kind in ("name", "section", "target", "entry") else 0
        if y - before - keep * leading - reserve < 44 and y < height - 51:
            canvas.showPage()
            y = height - 51
        else:
            y -= before
        for i, (part, indent) in enumerate(rows):
            if y - leading * (2 if len(rows) - i == 2 else 1) < 44:
                canvas.showPage()
                y = height - 51
            ink = HexColor("#" + color)
            canvas.setFillColor(ink)
            canvas.setStrokeColor(ink)
            canvas.setLineWidth(size * 0.023)
            obj = canvas.beginText(54 + indent, y - size)
            obj.setFont(FONT, size)
            if kind in ("name", "section", "entry"):
                obj.setTextRenderMode(2)
            obj.textOut(part)
            obj.setTextRenderMode(0)
            canvas.drawText(obj)
            y -= leading
        if kind == "section":
            canvas.setStrokeColor(HexColor("#BCD0DC"))
            canvas.setLineWidth(0.65)
            canvas.line(54, y, width - 54, y)
            y -= 4
    canvas.save()


def export_file(body: Export):
    out = BytesIO()
    if body.format == "docx":
        word_file(body.text, out, body.resume)
        mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    else:
        with _pdf_lock:
            pdf_file(body.text, out, body.resume)
        mime = "application/pdf"
    return Response(
        out.getvalue(),
        media_type=mime,
        headers={
            "Content-Disposition": f'attachment; filename="document.{body.format}"'
        },
    )
