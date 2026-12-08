/* =========================================================
   API LAYER — the only file teammates need to touch to plug in
   Gemini / Azure. Every function returns a Promise.

   Right now each one returns mock data after a short delay, so
   the screens work with no backend and no API keys.

   To go live: set USE_MOCK = false and fill in the fetch() calls.
   Keys stay on the Python backend (.env). NEVER put a key in this
   file: anything in /public is downloaded by every visitor.
   ========================================================= */

(function () {
  const USE_MOCK = true;
  const MOCK = window.BONDHU_MOCK;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // When the page is served by backend/server.py (http://localhost:8000/bondhu/)
  // the API lives on the same origin. When opened by double-click (file://)
  // there is no backend, so we stay on mock.
  const BASE = location.protocol.startsWith('http') ? '' : null;

  window.BondhuAPI = {
    /** Is the Python backend running? Uses the existing GET /api/health. */
    async checkBackend() {
      if (BASE === null) return false;
      try {
        const res = await fetch(`${BASE}/api/health`);
        return res.ok;
      } catch { return false; }
    },

    /** 02b: photo/PDF of a blank form → what form is it, which parts are the worker's.
     *  TODO(backend): new endpoint wrapping main.py's Gemini form-structure call
     *  (it already writes output/medical-blank.json with filled_by worker/doctor). */
    async recognizeForm(file) {
      if (USE_MOCK) { await wait(600); return MOCK.form; }
      const body = new FormData(); body.append('file', file);
      const res = await fetch(`${BASE}/api/recognize-form`, { method: 'POST', body });
      return res.json();
    },

    /** 04: photo of work permit → particulars, plus fields the OCR is unsure about.
     *  TODO(backend): OCR + Gemini sanity check (e.g. age < 16 → doubtful). */
    async scanCard(imageBlob) {
      if (USE_MOCK) { await wait(700); return MOCK.cardScan; }
      const body = new FormData(); body.append('file', imageBlob);
      const res = await fetch(`${BASE}/api/scan-card`, { method: 'POST', body });
      return res.json();
    },

    /** 09: worker's voice → text in their language.
     *  TODO(backend): Azure Speech-to-Text (bn-IN / ta-IN / my-MM). */
    async transcribe(audioBlob, lang) {
      if (USE_MOCK) { await wait(900); return { text: MOCK.speech.full }; }
      const body = new FormData(); body.append('audio', audioBlob); body.append('language', lang);
      const res = await fetch(`${BASE}/api/transcribe`, { method: 'POST', body });
      return res.json();
    },

    /** 10: worker's words → short English text for the form field.
     *  TODO(backend): Azure Translator, then Gemini to make it form-style.
     *  The existing POST /api/translate translates whole documents; this is per-answer. */
    async toFormEnglish(questionKey, text, lang) {
      if (USE_MOCK) {
        await wait(1500);
        const isDemo = text === MOCK.speech.full || text.includes('পা');
        return { english: isDemo ? MOCK.speech.english : `(AI translation of: ${text})` };
      }
      const res = await fetch(`${BASE}/api/answer-to-english`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: questionKey, text, language: lang }),
      });
      return res.json();
    },

    /** "Listen" buttons: read text aloud in the worker's language.
     *  Mock uses the browser's built-in voice if it has one.
     *  TODO(backend): Azure Text-to-Speech for reliable Bengali/Tamil/Burmese voices. */
    async speak(text, lang = 'bn') {
      const voiceLang = { bn: 'bn-IN', ta: 'ta-IN', my: 'my-MM', en: 'en-GB' }[lang] || 'bn-IN';
      if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = voiceLang;
        const hasVoice = speechSynthesis.getVoices().some((v) => v.lang.startsWith(voiceLang.slice(0, 2)));
        speechSynthesis.speak(u);
        return { played: true, hasVoice };
      }
      return { played: false, hasVoice: false };
    },
  };
})();
