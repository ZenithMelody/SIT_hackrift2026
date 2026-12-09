# Bondhu — Multilingual Form Assistant (PrototypeMerge)

Bondhu ("friend" in Bengali) helps migrant workers in Singapore understand official English forms step by step in their preferred language. **Bondhu advises how to fill each field — it never fills or submits forms for the user.**

## What was merged
- **`ryan-branch`** ([`main.py`](main.py)): Gemini structured form extraction (`FormStructure` / `FormField` JSON).
- **`xy-ocr-branch`** ([`orc_main.py`](orc_main.py), [`backend/server.py`](backend/server.py), [`public/`](public/)): Azure Translator integration, OCR/PDF extraction, FastAPI backend, and original web UI (still available at `/legacy/`).
- **`jetUI`** ([`public/bondhu/`](public/bondhu/)): Mobile-first Bondhu UI, extended on `PrototypeMerge` with live camera/upload scanning, WIP prompts, and the advisory **Step-by-Step Guide** (`03b-guide`).

## Current Scope & Modularity (`backend/form_registry.py`)
- **Supported forms (for now):**
  - MOM Medical Examination Form (`medical`)
  - Dependant's / Long-Term Visit Pass Application Form (`visit_pass`)
  - Any other detected form triggers a clear **WIP** notice. To add a new form later, append one entry to `SUPPORTED_FORMS` in `backend/form_registry.py`.
- **Supported languages (for now):**
  - Active: **Bengali (`bn`)** and **English (`en`)**
  - WIP (prompts user when selected): **Tamil (`ta`)**, **Burmese (`my`)**, **Mandarin (`zh-Hans`)**, **Hindi (`hi`)**. To enable any language later, flip `"status": "wip"` → `"active"` in `LANGUAGE_CONFIG` in `backend/form_registry.py`.

## Quick Start

1. Install dependencies:
   ```bash
   python -m pip install -r requirements.txt
   ```
   *(This is everything the Bondhu web app and form scanning need. XY's OCR/PDF extras (EasyOCR etc.) are in `requirements-ocr.txt` and only needed for the `/legacy/` page's translate-a-PDF feature.)*

2. Configure `.env`: copy `.env.example`, name the copy `.env` (same folder), and fill in your keys. `.env` is git-ignored, so it never gets uploaded.
   - `GEMINI_API_KEY` and `GEMINI_MODEL` (or `GEMINI_MODELS`) for live Gemini form extraction
   - `AZURE_TRANSLATOR_KEY`, `AZURE_TRANSLATOR_REGION`, and `AZURE_TRANSLATOR_ENDPOINT` for Bengali translation via XY's `AzureTranslator`

3. Start the backend + Bondhu UI:
   ```bash
   python -m uvicorn server:app --app-dir backend --reload
   ```
   - Main Bondhu UI: http://localhost:8000/ (redirects to `/bondhu/`)
   - XY's original web UI: http://localhost:8000/legacy/

## Demo flow (the story)
1. Language → promises → **choose a form**: tap the MOM demo form, take a photo, or upload a photo/PDF.
2. **Your part** of the form, then the **step-by-step guide** (what each line means, in Bengali).
3. On the guide's last step, **Prepare answers** (or "Prepare my answers by voice" on the Your part screen) leads into the voice flow: scan work permit → check details → 9 health questions by voice → read-back → all answers → consent → **printable English answer sheet** → **volunteer check**. The worker copies the sheet onto the real form; Bondhu never submits anything.
   (The voice flow is written for the MOM medical form and still uses sample data for the card scan and speech.)

## Notes for the demo
- **No internet / no keys?** Double-click `public/bondhu/index.html` to open the whole flow with sample data.
- The MOM demo button uses the saved copy in `output/medical-blank.json`, so it does not need Gemini. Without an Azure key the guide shows in English with a note.
- A real photo or PDF goes to Gemini (about 10–30 seconds). Use JPG, PNG or PDF (iPhone HEIC photos are not accepted). If Gemini fails, a file whose name contains "medical" or "pass" falls back to the saved copy.
- "Listen" uses the computer's own voices. If no Bengali voice is available, the app says so. Microsoft Edge usually has online Bengali (Bangla) voices, so try the demo in Edge if Chrome stays quiet.
