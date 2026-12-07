from io import BytesIO
from pathlib import Path
from typing import Literal
from zipfile import ZipFile

from docx import Document
from docx.oxml.ns import qn
from docx.shared import Pt, RGBColor, Mm
from reportlab.lib.colors import HexColor
from fastapi import HTTPException, Response, UploadFile
from pydantic import BaseModel, Field
from pypdf import PdfReader
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
from reportlab.pdfgen.canvas import Canvas

pdfmetrics.registerFont(UnicodeCIDFont("STSong-Light"))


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
    }
    first = True
    gap = False
    for line in text.expandtabs().splitlines():
        if not line.strip():
            gap = True
            continue
        key = line.strip().lower().rstrip(":：")
        section = resume and key in headings
        target = resume and key.startswith(("target role ·", "目标职位 ·"))
        bullet = resume and line.lstrip().startswith(("- ", "• "))
        kind = (
            "section"
            if section
            else "target"
            if target
            else "name"
            if first and len(line) < 90
            else "bullet"
            if bullet
            else "body"
        )
        size = {"name": 21, "section": 13, "target": 12}.get(kind, 11)
        color = "214878" if kind in ("section", "target") else "182331"
        before = 0 if first else 13 if section else 9 if gap else 4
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
        fmt.keep_with_next = kind in ("name", "section", "target")
        fmt.widow_control = True
        fmt.space_before = Pt(before)
        fmt.space_after = Pt(0)
        fmt.line_spacing = 1.18
        if kind == "bullet":
            fmt.left_indent = Pt(12)
            fmt.first_line_indent = Pt(-12)
        run = para.add_run(line)
        run.font.name = "Arial"
        # Give East Asian text its own font. Readers can substitute a local CJK face.
        run._element.rPr.rFonts.set(qn("w:eastAsia"), "Arial Unicode MS")
        run.font.size = Pt(size)
        run.font.bold = kind in ("name", "section")
        run.font.color.rgb = RGBColor.from_string(color)
    doc.core_properties.author = ""
    doc.core_properties.last_modified_by = ""
    doc.save(out)


def pdf_file(text, out, resume=False):
    width, height = A4
    canvas = Canvas(out, pagesize=A4)
    canvas.setTitle("Resume" if resume else "Application")
    canvas.setAuthor("")
    y = height - 54
    for line, kind, size, color, before in layout(text, resume):
        try:
            line.encode("cp1252")
            font = "Helvetica-Bold" if kind in ("name", "section") else "Helvetica"
        except UnicodeEncodeError:
            font = "STSong-Light"
        y -= before
        indent = 0
        reserve = 28 if kind in ("name", "section", "target") else 0
        while line:
            if y - size - reserve < 48:
                canvas.showPage()
                y = height - 54
            reserve = 0
            count = 0
            used = 0
            for char in line:
                used += pdfmetrics.stringWidth(char, font, size)
                if used > width - 108 - indent:
                    break
                count += 1
            if count < len(line):
                space = line.rfind(" ", 0, count)
                if space > 0 and (font != "STSong-Light" or space > count // 2):
                    count = space + 1
            canvas.setFont(font, size)
            canvas.setFillColor(HexColor("#" + color))
            text_line = canvas.beginText(54 + indent, y - size)
            for i, segment in enumerate(line[:count].split("·")):
                if i:
                    text_line.setFont("Helvetica", size)
                    text_line.textOut("·")
                if segment:
                    text_line.setFont(font, size)
                    text_line.textOut(segment)
            canvas.drawText(text_line)
            y -= size + 4
            indent = 12 if kind == "bullet" else 0
            line = line[count:]
            if not line:
                break
    canvas.save()


def export_file(body: Export):
    out = BytesIO()
    if body.format == "docx":
        word_file(body.text, out, body.resume)
        mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    else:
        pdf_file(body.text, out, body.resume)
        mime = "application/pdf"
    return Response(
        out.getvalue(),
        media_type=mime,
        headers={
            "Content-Disposition": f'attachment; filename="document.{body.format}"'
        },
    )
