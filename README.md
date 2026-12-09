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
   *(Minimum required to run the web app: `fastapi`, `uvicorn`, `python-multipart`, `google-genai`, `pydantic`, `python-dotenv`, `requests`.)*

2. Configure `.env`:
   - `GEMINI_API_KEY` and `GEMINI_MODEL` (or `GEMINI_MODELS`) for live Gemini form extraction
   - `AZURE_TRANSLATOR_KEY`, `AZURE_TRANSLATOR_REGION`, and `AZURE_TRANSLATOR_ENDPOINT` for Bengali translation via XY's `AzureTranslator`

3. Start the backend + Bondhu UI:
   ```bash
   python -m uvicorn server:app --app-dir backend --reload
   ```
   - Main Bondhu UI: http://localhost:8000/ (redirects to `/bondhu/`)
   - XY's original web UI: http://localhost:8000/legacy/
