# Bondhu UI (clickable prototype)

Plain HTML, CSS and JavaScript. No framework, no install, no build step.
Built from the Figma file (① Prototype page, ③ Tokens & components).

## How to open it

**Easiest:** double-click `public/bondhu/index.html`. It opens in your browser.
On a laptop you see a phone in the middle and a list of all screens on the right.
Click through it like the Figma prototype. Everything works with mock data.

**With the Python backend** (same command as the main README):

```
python -m uvicorn server:app --app-dir backend --reload
```

then open http://localhost:8000/bondhu/ . The page checks `GET /api/health` and logs
whether the backend was found (browser console).

**On a phone:** open the same URL from a phone on the same Wi-Fi, or just shrink the
browser window under 480px wide. The fake status bar and phone frame disappear.

## Files

| File | What it is |
|---|---|
| `index.html` | All 19 screens. Each `<section data-screen="…">` is one Figma frame. |
| `css/bondhu.css` | Colours, fonts and every component. Colour names match the Figma variables (turmeric, leaf, ink, kumkum, paper). |
| `js/app.js` | Screen switching and button logic. |
| `js/api.js` | **The only file to edit to plug in Gemini / Azure.** Each function returns mock data now, with a TODO saying which API it should call. |
| `js/mock-data.js` | The fake worker, form and answers. All synthetic. |
| `js/icons.js` | Icons and the kolam progress, exported from Figma. |
| `assets/` | Mic states, camera corners, shutter (exported from Figma). |

## For the backend teammates

Set `USE_MOCK = false` in `js/api.js` and add these endpoints to `backend/server.py`
(names are suggestions, change them in `api.js` if you prefer):

- `POST /api/recognize-form` (file) → `{ title, issuer, workerQuestions }`. main.py's Gemini call already produces this shape in `output/medical-blank.json`.
- `POST /api/scan-card` (file) → `{ name, fin, dob, sex, nationality, doubtful: ["dob"] }`
- `POST /api/transcribe` (audio, language) → `{ text }` (Azure Speech)
- `POST /api/answer-to-english` (question, text, language) → `{ english }` (Azure Translator + Gemini)
- Text-to-speech: `speak()` uses the browser voice for now; swap in Azure TTS.

**Keys never go in this folder.** Everything in `public/` is sent to every visitor's browser.
Keys stay in `.env`, read only by the Python backend.

## Not done yet (mock only)

- No real camera or microphone recording; buttons move to the next screen.
- UI text is Bengali only. Picking Tamil/Burmese/English changes the language chip, not the text.
- Print prints the answer sheet only (browser print dialog).
