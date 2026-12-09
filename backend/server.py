from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse, Response
from pydantic import BaseModel
from fastapi.staticfiles import StaticFiles

from pathlib import Path
import sys
import tempfile
import logging

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from main import MIME, extract_form_structure
from orc_main import AzureTranslator, extract_pages
from backend.form_registry import (
    SUPPORTED_FORMS,
    build_step_guide,
    classify_form,
    get_language,
    get_public_config,
    guess_form_key_from_filename,
    load_cached_form_json,
)
from backend.answer_tools import translate_answers
from backend.pdf_fill import answer_sheet_pdf, fill_pdf
import json
import re

app = FastAPI(title="Bondhu API")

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


# Make the browser always fetch the newest Bondhu screens, scripts and styles,
# so a normal refresh shows changes (no stale cached files during the demo).
@app.middleware("http")
async def no_cache_for_ui(request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/bondhu"):
        response.headers["Cache-Control"] = "no-cache"
    return response

# Supported languages (preserved for XY's /api/translate endpoint)
LANGUAGES = {
    "English": "en",
    "Bengali": "bn",
    "Tamil": "ta",
    "Burmese": "my",
    "Mandarin": "zh-Hans",
    "Hindi": "hi",
}

ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


def _gemini_error_detail(err: Exception) -> str:
    """Plain-words reason for a failed Gemini call, shown in the Bondhu UI."""
    text = str(err)
    if "GEMINI_API_KEY" in text:
        return (
            "The Gemini key is not set up on this computer. Add GEMINI_API_KEY "
            "to the .env file in the main project folder, then restart the server."
        )
    return f"Could not read the form with Gemini right now: {text}"


@app.get("/api/health")
def health_check():
    return {
        "success": True,
        "message": "Bondhu backend connected successfully!",
    }


@app.get("/api/config")
def api_config():
    """Return modular language and supported-form registries for the UI."""
    return {
        "success": True,
        **get_public_config(),
    }


@app.get("/api/demo-form/{form_key}")
def demo_form(
    form_key: str,
    language: str = Query(default="bn"),
):
    """
    Return the step-by-step advisory guide for one of the built-in sample forms
    ('medical' or 'visit_pass'), using cached JSON + XY's Azure Translator.
    """
    lang_cfg = get_language(language)
    if not lang_cfg:
        raise HTTPException(status_code=400, detail="Unsupported language code.")

    if lang_cfg["status"] != "active":
        return {
            "success": True,
            "supported": False,
            "wip": True,
            "wip_reason": "language",
            "language": lang_cfg["code"],
            "language_en": lang_cfg["en"],
            "message": f"{lang_cfg['en']} is currently a work in progress (WIP). Please choose Bengali, Mandarin or English for now.",
        }

    if form_key not in SUPPORTED_FORMS:
        return {
            "success": True,
            "supported": False,
            "wip": True,
            "wip_reason": "form",
            "message": "This form type is a work in progress (WIP). Currently supported: Medical Examination Form and Visit Pass Form.",
            "supported_forms": get_public_config()["supported_forms"],
        }

    form_struct = load_cached_form_json(form_key)
    source = "cached_json"

    if form_struct is None:
        sample_pdf = ROOT_DIR / SUPPORTED_FORMS[form_key]["sample_input"]
        if not sample_pdf.exists():
            raise HTTPException(status_code=404, detail="Sample form file not found.")
        try:
            form_struct, _ = extract_form_structure(
                data=sample_pdf.read_bytes(),
                mime_type=MIME[sample_pdf.suffix.lower()],
            )
        except Exception as gemini_err:
            logger.warning("Demo form extraction failed: %s", gemini_err)
            raise HTTPException(status_code=503, detail=_gemini_error_detail(gemini_err))
        source = "gemini_live"

    return build_step_guide(
        form=form_struct,
        form_key=form_key,
        language_code=lang_cfg["code"],
        source=source,
    )


@app.post("/api/recognize-form")
async def recognize_form(
    file: UploadFile = File(...),
    language: str = Form("bn"),
):
    """
    Accept a photographed or uploaded blank form (PDF/JPG/PNG):
    1. Validate language (active vs WIP).
    2. Run Ryan's Gemini form-structure extractor (with cached fallback for sample forms).
    3. Verify the form is one of the currently supported types (Medical or Visit Pass);
       otherwise return a friendly WIP response.
    4. Build the advisory step-by-step filling guide and translate via XY's Azure Translator.
    """
    lang_cfg = get_language(language)
    if not lang_cfg:
        raise HTTPException(status_code=400, detail="Unsupported language code.")

    if lang_cfg["status"] != "active":
        return {
            "success": True,
            "supported": False,
            "wip": True,
            "wip_reason": "language",
            "language": lang_cfg["code"],
            "language_en": lang_cfg["en"],
            "message": f"{lang_cfg['en']} is currently a work in progress (WIP). Please choose Bengali, Mandarin or English for now.",
        }

    filename = file.filename or "uploaded_form.jpg"
    file_ext = Path(filename).suffix.lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF, JPG, or PNG file.",
        )

    try:
        file_content = await file.read(MAX_FILE_SIZE + 1)
        if len(file_content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="File is too large. Maximum size is 10 MB.",
            )
        if not file_content:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty.",
            )

        mime_type = MIME[file_ext]
        source = "gemini_live"

        try:
            form_struct, seconds = extract_form_structure(
                data=file_content,
                mime_type=mime_type,
            )
            logger.info(
                "Gemini extracted '%s' (%d fields) in %.1fs",
                form_struct.form_title,
                len(form_struct.fields),
                seconds,
            )
        except Exception as gemini_err:
            logger.warning("Live Gemini extraction failed: %s", gemini_err)
            fallback_key = guess_form_key_from_filename(filename)
            form_struct = load_cached_form_json(fallback_key) if fallback_key else None
            if form_struct is None:
                raise HTTPException(
                    status_code=503 if "GEMINI_API_KEY" in str(gemini_err) else 502,
                    detail=_gemini_error_detail(gemini_err),
                )
            source = "cached_fallback"

        form_key = classify_form(form_struct, filename=filename)
        if form_key is None:
            return {
                "success": True,
                "supported": False,
                "wip": True,
                "wip_reason": "form",
                "form_title_en": form_struct.form_title,
                "message": (
                    f"Detected '{form_struct.form_title}', which is not supported yet (WIP). "
                    "For now, Bondhu supports the MOM Medical Examination Form and Dependant's / Long-Term Visit Pass Form."
                ),
                "supported_forms": get_public_config()["supported_forms"],
            }

        return build_step_guide(
            form=form_struct,
            form_key=form_key,
            language_code=lang_cfg["code"],
            source=source,
        )

    except HTTPException:
        raise
    except Exception:
        logger.exception("Form recognition failed")
        raise HTTPException(
            status_code=500,
            detail="Form recognition failed. Please check the backend terminal.",
        )
    finally:
        await file.close()


class AnswerItem(BaseModel):
    id: str
    text: str = ""
    field_type: str = "text"


class TranslateAnswersRequest(BaseModel):
    language: str = "bn"
    items: list[AnswerItem]


@app.post("/api/translate-answers")
def api_translate_answers(req: TranslateAnswersRequest):
    """Worker's answers (Bengali voice/typing) -> short English for the form."""
    lang_cfg = get_language(req.language)
    azure_code = lang_cfg["azure_code"] if lang_cfg else req.language
    return translate_answers([i.model_dump() for i in req.items], azure_code)


@app.post("/api/fill-form")
async def api_fill_form(
    answers: str = Form(...),
    form_key: str = Form(""),
    title: str = Form(""),
    file: UploadFile | None = File(None),
):
    """
    Write the English answers onto the form and return a PDF to print or save.
    - Uploaded digital PDF: the SAME PDF with the answers written in.
    - Built-in demo form: the sample PDF from /input with the answers written in.
    - Photo of a paper form: a clean English answer sheet (stretch goal: write onto the photo).
    Nothing is saved on the server.
    """
    try:
        items = json.loads(answers)
        assert isinstance(items, list)
    except Exception:
        raise HTTPException(status_code=400, detail="Answers were not readable.")

    pdf_bytes = None
    is_image = False
    if file is not None and file.filename:
        ext = Path(file.filename).suffix.lower()
        data = await file.read(MAX_FILE_SIZE + 1)
        await file.close()
        if len(data) > MAX_FILE_SIZE:
            raise HTTPException(status_code=413, detail="File is too large. Maximum size is 10 MB.")
        if ext == ".pdf":
            pdf_bytes = data
        else:
            is_image = True
    elif form_key in SUPPORTED_FORMS:
        sample = ROOT_DIR / SUPPORTED_FORMS[form_key]["sample_input"]
        if sample.exists() and sample.suffix.lower() == ".pdf":
            pdf_bytes = sample.read_bytes()

    try:
        if pdf_bytes and not is_image:
            out = fill_pdf(pdf_bytes, items)
        else:
            out = answer_sheet_pdf(title or "Form answers", items)
    except Exception:
        logger.exception("Filling the form failed")
        raise HTTPException(status_code=500, detail="Could not write the answers onto the form.")

    safe = re.sub(r"[^A-Za-z0-9_-]+", "-", form_key or "form").strip("-") or "form"
    return Response(
        content=out,
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="bondhu-filled-{safe}.pdf"'},
    )


@app.post("/api/translate")
async def translate_form(
    file: UploadFile = File(...),
    language: str = Form(...),
):
    # Check file type
    file_ext = Path(file.filename or "").suffix.lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF, JPG, or PNG file.",
        )

    # Check selected language
    if language not in LANGUAGES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported language selected.",
        )

    temp_path = None

    try:
        # Read uploaded file, with a size limit
        file_content = await file.read(MAX_FILE_SIZE + 1)

        if len(file_content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="File is too large. Maximum size is 10 MB.",
            )

        if not file_content:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty.",
            )

        # Save temporarily so PyMuPDF can open it
        with tempfile.NamedTemporaryFile(
            suffix=file_ext,
            delete=False,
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
                    target_language,
                )

            translated_pages.append(
                {
                    "page": page_number,
                    "source_type": source_type,
                    "text": translated_text,
                }
            )

        return {
            "success": True,
            "language": language,
            "pages": translated_pages,
        }

    except HTTPException:
        raise

    except RuntimeError as exc:
        logger.exception("Translation configuration or API error")
        raise HTTPException(
            status_code=500,
            detail=str(exc),
        )

    except Exception:
        logger.exception("Translation failed")
        raise HTTPException(
            status_code=500,
            detail="Translation failed. Please check the backend terminal.",
        )

    finally:
        # Delete temporary uploaded file
        if temp_path and temp_path.exists():
            temp_path.unlink()

        await file.close()


PUBLIC_DIR = ROOT_DIR / "public"
BONDHU_DIR = PUBLIC_DIR / "bondhu"


@app.get("/")
def root_redirect():
    """Open Jet's Bondhu UI as the primary prototype app."""
    return RedirectResponse(url="/bondhu/")


if BONDHU_DIR.exists():
    app.mount("/bondhu", StaticFiles(directory=str(BONDHU_DIR), html=True), name="bondhu")

if PUBLIC_DIR.exists():
    # Keep XY's original web page intact and accessible at /legacy/
    app.mount("/legacy", StaticFiles(directory=str(PUBLIC_DIR), html=True), name="legacy")
