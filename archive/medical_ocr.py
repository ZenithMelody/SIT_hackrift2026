
from pathlib import Path
import fitz  # PyMuPDF
import easyocr
import numpy as np
from pdf2image import convert_from_path
from deep_translator import GoogleTranslator
import time
import pymupdf

from torch import chunk

INPUT_FOLDER = Path("input")
OUTPUT_FOLDER = Path("output")

OUTPUT_FOLDER.mkdir(exist_ok=True)

# Initialize OCR
reader = easyocr.Reader(['en'], gpu=False)

# English to Simplified Chinese
translator = GoogleTranslator(
    source='en',
    target='zh-CN'
)


def extract_pdf_text(pdf_path):

    extracted_pages = []

    # Open PDF
    document = pymupdf.open(pdf_path)

    for page_number, page in enumerate(document):

        # First attempt: extract selectable text
        text = page.get_text("text").strip()

        # Second attempt: OCR scanned pages
        if len(text) < 20:

            images = convert_from_path(
                pdf_path,
                dpi=250,
                first_page=page_number + 1,
                last_page=page_number + 1
            )

            image = np.array(images[0])

            results = reader.readtext(
                image,
                detail=0
            )

            text = "\n".join(results)

        extracted_pages.append(text)

    document.close()

    return extracted_pages


import time
from deep_translator import GoogleTranslator

translator = GoogleTranslator(
    source="en",
    target="zh-CN"
)

def translate_text(text):

    if not text.strip():
        return ""

    chunks = [
        text[i:i + 1500]
        for i in range(0, len(text), 1500)
    ]

    translated = []

    for index, chunk in enumerate(chunks):

        success = False

        for attempt in range(3):

            try:
                result = translator.translate(chunk)

                translated.append(result)
                success = True

                # Wait between requests
                time.sleep(2)

                break

            except Exception as error:

                print(
                    f"Translation attempt {attempt + 1} "
                    f"failed: {error}"
                )

                time.sleep(5 * (attempt + 1))

        if not success:
            raise RuntimeError(
                f"Translation failed at chunk {index + 1}"
            )

    return "\n".join(translated)


def process_pdf(pdf_path):

    print("Processing:", pdf_path.name)

    pages = extract_pdf_text(str(pdf_path))

    translated_pages = []

    for number, page_text in enumerate(pages, start=1):

        print(f"Translating page {number}...")

        chinese_text = translate_text(page_text)

        translated_pages.append(
            f"第 {number} 页\n{chinese_text}"
        )

    # Save translated text
    output_file = (
        OUTPUT_FOLDER /
        f"{pdf_path.stem}_chinese.txt"
    )

    output_file.write_text(
        "\n\n".join(translated_pages),
        encoding="utf-8"
    )

    print("Saved:", output_file)


# Process all PDFs
for pdf_file in INPUT_FOLDER.glob("*.pdf"):
    try:
        process_pdf(pdf_file)
    except Exception as error:
        print(f"Failed: {pdf_file.name}: {error}")

print("All documents processed!")
