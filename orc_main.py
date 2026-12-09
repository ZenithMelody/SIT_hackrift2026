from __future__ import annotations

import argparse
import os
import sys
import time
import uuid
from pathlib import Path

import requests
from dotenv import load_dotenv
from xml.sax.saxutils import escape

BASE_DIR = Path(__file__).resolve().parent
INPUT_DIR = BASE_DIR / "input"
OUTPUT_DIR = BASE_DIR / "output"
FONT_DIR = BASE_DIR / "fonts"

load_dotenv(BASE_DIR / ".env")


def required_env(name: str) -> str:
    value = os.getenv(name, "").strip()
    if not value:
        raise RuntimeError(
            f"Missing {name}. Copy .env.example to .env and fill in your Azure details."
        )
    return value


def split_text(text: str, max_chars: int = 4500) -> list[str]:
    """Split text at paragraph/line boundaries where possible."""
    text = text.strip()
    if not text:
        return []

    chunks: list[str] = []
    current = ""

    # Keep line breaks as much as possible so form labels remain readable.
    for line in text.splitlines():
        pieces = [line[i:i + max_chars] for i in range(0, len(line), max_chars)] or [""]
        for piece in pieces:
            candidate = piece if not current else current + "\n" + piece
            if len(candidate) > max_chars and current:
                chunks.append(current)
                current = piece
            else:
                current = candidate

    if current:
        chunks.append(current)
    return chunks


class AzureTranslator:
    def __init__(self) -> None:
        self.key = required_env("AZURE_TRANSLATOR_KEY")
        self.endpoint = os.getenv(
            "AZURE_TRANSLATOR_ENDPOINT",
            "https://api.cognitive.microsofttranslator.com/",
        ).strip().rstrip("/")
        self.region = os.getenv("AZURE_TRANSLATOR_REGION", "").strip()
        self.session = requests.Session()

    def translate_batch(self, texts:list[str], target_language: str = "zh-Hans", source_language: str = "en") -> list[str]:
        if not texts:
            return []

        url = f"{self.endpoint}/translate"
        params = {"api-version": "3.0", "from": source_language, "to": target_language}
        headers = {
            "Ocp-Apim-Subscription-Key": self.key,
            "Content-Type": "application/json; charset=UTF-8",
            "X-ClientTraceId": str(uuid.uuid4()),
        }
        # Required for regional/multi-service resources; optional for a
        # single-service global Translator resource.
        if self.region:
            headers["Ocp-Apim-Subscription-Region"] = self.region

        body = [{"Text": text} for text in texts]

        for attempt in range(5):
            try:
                response = self.session.post(
                    url, params=params, headers=headers, json=body, timeout=60
                )
                if response.status_code in (429, 500, 502, 503, 504):
                    if attempt < 4:
                        retry_after = response.headers.get("Retry-After")
                        wait = float(retry_after) if retry_after else min(2 ** attempt, 30)
                        print(f"Azure temporarily unavailable (HTTP {response.status_code}); retrying in {wait:g}s...")
                        time.sleep(wait)
                        continue

                if not response.ok:
                    try:
                        detail = response.json()
                    except ValueError:
                        detail = response.text[:1000]
                    raise RuntimeError(
                        f"Azure Translator returned HTTP {response.status_code}: {detail}"
                    )

                data = response.json()
                if len(data) != len(texts):
                    raise RuntimeError(
                        f"Azure returned {len(data)} translations for {len(texts)} text chunks."
                    )
                return [item["translations"][0]["text"] for item in data]

            except requests.RequestException as exc:
                if attempt == 4:
                    raise RuntimeError(f"Could not connect to Azure Translator: {exc}") from exc
                wait = min(2 ** attempt, 30)
                print(f"Network error; retrying in {wait}s: {exc}")
                time.sleep(wait)

        raise RuntimeError("Translation failed after retries.")

    def translate(self,text: str,target_language: str = "zh-Hans") -> str:
        chunks = split_text(text)
        translated: list[str] = []

        batch: list[str] = []
        batch_chars = 0

        for chunk in chunks:
            if batch and (
                len(batch) >= 20
                or batch_chars + len(chunk) > 30000
            ):
                translated.extend(
                    self.translate_batch(batch, target_language)
                )
                batch = []
                batch_chars = 0

            batch.append(chunk)
            batch_chars += len(chunk)

        if batch:
            translated.extend(
                self.translate_batch(batch, target_language)
            )

        return "\n".join(translated)

_OCR_READER = None


def _get_ocr_reader():
    global _OCR_READER
    if _OCR_READER is None:
        try:
            import easyocr
            _OCR_READER = easyocr.Reader(["en"], gpu=False)
        except Exception as exc:
            raise RuntimeError(
                "EasyOCR could not start. Install it with `pip install easyocr` "
                f"or run with --no-ocr for text-based PDFs. Details: {exc}"
            ) from exc
    return _OCR_READER


def extract_pages(pdf_path: Path, use_ocr: bool = True) -> list[tuple[str, str]]:
    """Return (source_type, text) for every page; OCR only when PDF text is absent."""
    import numpy as np
    import pymupdf

    document = pymupdf.open(pdf_path)
    results: list[tuple[str, str]] = []
    ocr_reader = None

    try:
        for page_index, page in enumerate(document):
            text = page.get_text("text", sort=True).strip()
            if len(text) >= 20 or not use_ocr:
                results.append(("PDF text", text))
                print(f"  Page {page_index + 1}: extracted embedded text ({len(text)} chars)")
                continue

            print(f"  Page {page_index + 1}: little/no embedded text; running OCR...")
            if ocr_reader is None:
                ocr_reader = _get_ocr_reader()

            pix = page.get_pixmap(
                matrix=pymupdf.Matrix(2, 2),
                colorspace=pymupdf.csRGB,
                alpha=False,
            )
            image = np.frombuffer(pix.samples, dtype=np.uint8)
            image = image.reshape(pix.height, pix.width, pix.n)
            if pix.n == 4:
                image = image[:, :, :3]

            lines = ocr_reader.readtext(image, detail=0, paragraph=False)
            ocr_text = "\n".join(str(line) for line in lines).strip()
            results.append(("OCR", ocr_text))
            print(f"  Page {page_index + 1}: OCR extracted {len(ocr_text)} chars")
    finally:
        document.close()

    return results


def make_pdf(translated_pages: list[str], output_pdf: Path) -> None:
    from reportlab.lib import colors
    from reportlab.lib.enums import TA_LEFT
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.platypus import (
        PageBreak,
        Paragraph,
        SimpleDocTemplate,
        Spacer,
    )

    font_path = Path(
        os.getenv(
            "CHINESE_FONT_PATH",
            str(FONT_DIR / "NotoSansSC-Regular.ttf"),
        )
    )
    if not font_path.is_absolute():
        font_path = BASE_DIR / font_path

    if not font_path.exists():
        raise FileNotFoundError(
            "Chinese font not found:\n"
            f"  {font_path}\n"
            "Download a Simplified Chinese .ttf font (for example Noto Sans SC), "
            "place it in the fonts folder, and name it NotoSansSC-Regular.ttf. "
            "See README.md."
        )

    pdfmetrics.registerFont(TTFont("ChineseFont", str(font_path)))

    doc = SimpleDocTemplate(
        str(output_pdf),
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title="中文医疗表格（机器翻译草稿）",
        author="PDF OCR Translation",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "ChineseTitle",
        parent=styles["Title"],
        fontName="ChineseFont",
        fontSize=17,
        leading=23,
        alignment=TA_LEFT,
        textColor=colors.HexColor("#17365D"),
        spaceAfter=8 * mm,
        wordWrap="CJK",
    )
    page_style = ParagraphStyle(
        "ChinesePageHeading",
        parent=styles["Heading2"],
        fontName="ChineseFont",
        fontSize=12,
        leading=18,
        textColor=colors.HexColor("#333333"),
        spaceBefore=2 * mm,
        spaceAfter=4 * mm,
        wordWrap="CJK",
    )
    body_style = ParagraphStyle(
        "ChineseBody",
        parent=styles["BodyText"],
        fontName="ChineseFont",
        fontSize=10.5,
        leading=16,
        alignment=TA_LEFT,
        spaceAfter=2.5 * mm,
        wordWrap="CJK",
    )

    story = [
        Paragraph("中文医疗表格（机器翻译草稿）", title_style),
        Paragraph(
            "注意：本文件由 OCR 和机器翻译自动生成，必须由合格的医疗双语人员核对后方可用于临床或患者沟通。",
            body_style,
        ),
        Spacer(1, 3 * mm),
    ]

    for page_number, page_text in enumerate(translated_pages, start=1):
        if page_number > 1:
            story.append(PageBreak())

        story.append(Paragraph(f"原 PDF 第 {page_number} 页", page_style))

        if not page_text.strip():
            story.append(Paragraph("（未检测到可识别文字）", body_style))
            continue

        # Escape XML special characters, then preserve line breaks.
        for line in page_text.splitlines():
            safe_line = escape(line.strip()) if line.strip() else "&#160;"
            story.append(Paragraph(safe_line, body_style))

    doc.build(story)


def process_pdf(pdf_path: Path, translator: AzureTranslator, use_ocr: bool = True) -> None:
    print(f"\nProcessing: {pdf_path.name}")
    page_data = extract_pages(pdf_path, use_ocr=use_ocr)

    translated_pages: list[str] = []
    for page_number, (source_type, source_text) in enumerate(page_data, start=1):
        print(f"  Translating page {page_number} ({source_type})...")
        if not source_text.strip():
            translated_pages.append("")
            continue
        translated_pages.append(translator.translate(source_text))

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    txt_path = OUTPUT_DIR / f"{pdf_path.stem}_zh_CN.txt"
    pdf_path_out = OUTPUT_DIR / f"{pdf_path.stem}_zh_CN.pdf"

    txt_parts = []
    for page_number, translated in enumerate(translated_pages, start=1):
        txt_parts.append(f"===== 第 {page_number} 页 =====\n{translated}")
    txt_path.write_text("\n\n".join(txt_parts), encoding="utf-8")

    make_pdf(translated_pages, pdf_path_out)
    print(f"  Saved translated text: {txt_path}")
    print(f"  Saved Chinese PDF:     {pdf_path_out}")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="OCR PDFs and translate English text to Simplified Chinese using Azure Translator."
    )
    parser.add_argument(
        "--no-ocr",
        action="store_true",
        help="Do not run OCR; only extract selectable PDF text.",
    )
    parser.add_argument(
        "--test-azure",
        action="store_true",
        help="Send a short test phrase to Azure Translator and exit.",
    )
    args = parser.parse_args()

    try:
        translator = AzureTranslator()

        if args.test_azure:
            print("Azure test:", translator.translate("Patient medical history"))
            return 0

        INPUT_DIR.mkdir(parents=True, exist_ok=True)
        OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
        pdf_files = sorted(INPUT_DIR.glob("*.pdf"))

        if not pdf_files:
            print(f"No PDF files found in: {INPUT_DIR}")
            return 0

        succeeded = 0
        failed = 0

        for pdf_file in pdf_files:
            try:
                process_pdf(pdf_file, translator, use_ocr=not args.no_ocr)
                succeeded += 1
            except Exception as exc:
                failed += 1
                print(f"FAILED: {pdf_file.name}: {exc}")

        print("\nProcessing summary")
        print(f"Successful: {succeeded}")
        print(f"Failed:     {failed}")
        return 1 if failed else 0

    except Exception as exc:
        print(f"SETUP ERROR: {exc}")
        return 1


if __name__ == "__main__":
    sys.exit(main())
