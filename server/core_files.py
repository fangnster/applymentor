from io import BytesIO
from pathlib import Path
from typing import Literal
from zipfile import ZipFile

from docx import Document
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


def pdf_file(text, out):
    width, height = A4
    canvas = Canvas(out, pagesize=A4)
    canvas.setTitle("ApplyTrellis")
    y = height - 56
    for index, line in enumerate(text.expandtabs().splitlines()):
        size = 17 if index == 0 else 11
        font = (
            "STSong-Light"
            if not line.isascii()
            else ("Helvetica-Bold" if index == 0 else "Helvetica")
        )
        while True:
            if y < 52:
                canvas.showPage()
                y = height - 56
            count = 0
            used = 0
            for char in line:
                used += pdfmetrics.stringWidth(char, font, size)
                if used > width - 104:
                    break
                count += 1
            if count < len(line):
                space = line.rfind(" ", 0, count)
                if space > 0:
                    count = space + 1
            canvas.setFont(font, size)
            canvas.drawString(52, y, line[:count])
            y -= size + 5
            line = line[count:]
            if not line:
                break
    canvas.save()


def export_file(body: Export):
    out = BytesIO()
    if body.format == "docx":
        doc = Document()
        for n, line in enumerate(body.text.splitlines()):
            doc.add_paragraph(line, style="Title" if n == 0 else "Normal")
        doc.save(out)
        mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    else:
        pdf_file(body.text, out)
        mime = "application/pdf"
    return Response(
        out.getvalue(),
        media_type=mime,
        headers={
            "Content-Disposition": f'attachment; filename="document.{body.format}"'
        },
    )
