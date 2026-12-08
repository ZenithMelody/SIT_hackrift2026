
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from pathlib import Path
import sys
import tempfile
import logging

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from orc_main import AzureTranslator, extract_pages

app = FastAPI()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Allow communication with the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Supported languages
LANGUAGES = {
    "English": "en",
    "Bengali": "bn",
    "Tamil": "ta",
    "Burmese": "my",
    "Mandarin": "zh-Hans",
    "Hindi": "hi"
}

ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


@app.get("/api/health")
def health_check():
    return {
        "success": True,
        "message": "Bondhu backend connected successfully!"
    }


@app.post("/api/translate")
async def translate_form(
    file: UploadFile = File(...),
    language: str = Form(...)
):
    # Check file type
    file_ext = Path(file.filename or "").suffix.lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF, JPG, or PNG file."
        )

    # Check selected language
    if language not in LANGUAGES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported language selected."
        )

    temp_path = None

    try:
        # Read uploaded file, with a size limit
        file_content = await file.read(MAX_FILE_SIZE + 1)

        if len(file_content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="File is too large. Maximum size is 10 MB."
            )

        if not file_content:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty."
            )

        # Save temporarily so PyMuPDF can open it
        with tempfile.NamedTemporaryFile(
            suffix=file_ext,
            delete=False
        ) as temp_file:
            temp_file.write(file_content)
            temp_path = Path(temp_file.name)

        # Extract text from PDF/image pages
        page_data = extract_pages(temp_path, use_ocr=True)

        target_language = LANGUAGES[language]
        translator = AzureTranslator() if target_language != "en" else None

        translated_pages = []

        for page_number, (source_type, source_text) in enumerate(
            page_data, start=1
        ):
            if not source_text.strip():
                translated_text = ""
            elif target_language == "en":
                translated_text = source_text
            else:
                translated_text = translator.translate(
                    source_text,
                    target_language
                )

            translated_pages.append({
                "page": page_number,
                "source_type": source_type,
                "text": translated_text
            })

        return {
            "success": True,
            "language": language,
            "pages": translated_pages
        }

    except HTTPException:
        raise

    except RuntimeError as exc:
        logger.exception("Translation configuration or API error")
        raise HTTPException(
            status_code=500,
            detail=str(exc)
        )

    except Exception:
        logger.exception("Translation failed")
        raise HTTPException(
            status_code=500,
            detail="Translation failed. Please check the backend terminal."
        )

    finally:
        # Delete temporary uploaded file
        if temp_path and temp_path.exists():
            temp_path.unlink()

        await file.close()


PUBLIC_DIR = ROOT_DIR / "public"
if PUBLIC_DIR.exists():
    app.mount("/", StaticFiles(directory=str(PUBLIC_DIR), html=True), name="public")
