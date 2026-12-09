# Bondhu — Multilingual Form Assistant (PrototypeMerge)

Bondhu ("friend" in Bengali) helps migrant workers in Singapore understand official English forms step by step in their preferred language. The worker answers each question by voice or typing in Bengali; Bondhu translates the answers to English and writes them onto the **same PDF form**, ready to print or save. **The worker checks it and signs by hand. Bondhu never submits anything, and nothing is stored.**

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
  - Active: **Bengali (`bn`)**, **Mandarin / Simplified Chinese (`zh-Hans`)** and **English (`en`)**. The app's own words are written in Bengali in `index.html`; Chinese comes from `public/bondhu/js/i18n-zh.js` (swapped in when 中文 is picked).
  - WIP (prompts user when selected): **Tamil (`ta`)**, **Burmese (`my`)**, **Hindi (`hi`)**. To enable any language later, flip `"status": "wip"` → `"active"` in `LANGUAGE_CONFIG` in `backend/form_registry.py`.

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
**Main demo** (right-hand list on a laptop):
1. Language → promises → **choose a form**: the MOM demo form, or upload a digital PDF (photo of a paper form = stretch goal).
2. **Your part** of the form → **step-by-step**: each step explains the field in Bengali and has an answer box (mic for Bengali voice, typing, Yes/No, choices, date picker). "If yes, give details" steps only appear after a Yes. Signatures are left blank.
3. **Check answers**: every answer in Bengali + the English that goes on the form (editable). Bengali is translated to English by Azure; names and numbers are kept as said.
4. **Filled form**: the same PDF with the English answers written in (`/api/fill-form`, `backend/pdf_fill.py`). Open to print or save as PDF, start a new form, or erase everything.

**Backup demo**: the older mock voice screens (scan card → health questions → answer sheet → volunteer check), kept for the pitch.

## Notes for the demo
- **No internet / no keys?** Double-click `public/bondhu/index.html` to open the whole flow with sample data.
- The MOM demo button uses the saved copy in `output/medical-blank.json` and comes with **sample answers for a made-up worker**, so you can click straight through to the filled PDF. Without an Azure key the guide shows in English with a note.
- Opened by double-click (no server), the MOM demo uses a hand-written Bengali guide and shows a pre-made filled PDF (`public/bondhu/assets/demo-filled-medical.pdf`).
- Voice answers use the browser's own speech recognition (Chrome or Edge, needs internet and microphone permission). Typing always works.
- A real photo or PDF goes to Gemini (about 10–30 seconds). Use JPG, PNG or PDF (iPhone HEIC photos are not accepted). If Gemini fails, a file whose name contains "medical" or "pass" falls back to the saved copy.
- "Listen" uses the computer's own voices. If no Bengali voice is available, the app says so. Microsoft Edge usually has online Bengali (Bangla) voices, so try the demo in Edge if Chrome stays quiet.
