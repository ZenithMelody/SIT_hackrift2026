/* =========================================================
   API LAYER — connects Bondhu UI to backend/server.py
   (Ryan's Gemini extractor + XY's Azure Translator).

   When served over http://localhost:8000, live backend calls
   run automatically. When opened offline via file://, it
   falls back cleanly to mock-data.js.
   ========================================================= */

(function () {
  const MOCK = window.BONDHU_MOCK;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // Same-origin API when served by backend/server.py; null when opened as file://
  const BASE = location.protocol.startsWith('http') ? '' : null;
  const USE_MOCK = BASE === null;

  async function parseResponse(res) {
    const ct = res.headers.get('content-type') || '';
    const data = ct.includes('application/json') ? await res.json() : { detail: await res.text() };
    if (!res.ok) {
      throw new Error(data.detail || `Server error (${res.status})`);
    }
    return data;
  }

  window.BondhuAPI = {
    /** Is the Python backend running? Uses GET /api/health. */
    async checkBackend() {
      if (BASE === null) return false;
      try {
        const res = await fetch(`${BASE}/api/health`);
        return res.ok;
      } catch { return false; }
    },

    /** Fetch modular language & supported-form config from backend/form_registry.py. */
    async getConfig() {
      if (USE_MOCK) {
        return { success: true, languages: MOCK.languages };
      }
      const res = await fetch(`${BASE}/api/config`);
      return parseResponse(res);
    },

    /** 02a/02b: photo/PDF of a blank form → classify (medical / visit_pass / WIP),
     *  extract fields via Gemini (main.py), and build translated step-by-step guide (Azure). */
    async recognizeForm(file, lang = 'bn') {
      if (USE_MOCK) {
        await wait(600);
        const name = (file && file.name ? file.name : '').toLowerCase();
        if (name.includes('pass') || name.includes('visit')) return MOCK.offlineGuides.visit_pass;
        return MOCK.offlineGuides.medical;
      }
      const body = new FormData();
      body.append('file', file, file.name || 'captured_form.jpg');
      body.append('language', lang);
      const res = await fetch(`${BASE}/api/recognize-form`, { method: 'POST', body });
      return parseResponse(res);
    },

    /** 02a: load a built-in demo form ('medical' or 'visit_pass') with live Azure translation. */
    async getDemoForm(formKey, lang = 'bn') {
      if (USE_MOCK) {
        await wait(450);
        return MOCK.offlineGuides[formKey] || MOCK.offlineGuides.medical;
      }
      const res = await fetch(`${BASE}/api/demo-form/${encodeURIComponent(formKey)}?language=${encodeURIComponent(lang)}`);
      return parseResponse(res);
    },

    /** 04: photo of work permit → particulars (kept for future card-scan milestone). */
    async scanCard(imageBlob) {
      await wait(700);
      return MOCK.cardScan;
    },

    /** 09: worker's voice → text in their language (kept for future voice milestone). */
    async transcribe(audioBlob, lang) {
      await wait(900);
      return { text: MOCK.speech.full };
    },

    /** 10: worker's words → short English text (kept for future answer-prep milestone). */
    async toFormEnglish(questionKey, text, lang) {
      await wait(1500);
      const isDemo = text === MOCK.speech.full || text.includes('পা');
      return { english: isDemo ? MOCK.speech.english : `(AI translation of: ${text})` };
    },

    /** "Listen" buttons: read text aloud in the worker's language. */
    async speak(text, lang = 'bn') {
      const voiceLang = { bn: 'bn-IN', ta: 'ta-IN', my: 'my-MM', 'zh-Hans': 'zh-CN', hi: 'hi-IN', en: 'en-GB' }[lang] || 'bn-IN';
      if (!('speechSynthesis' in window)) return { played: false, hasVoice: false };
      // Chrome loads its voice list a moment after the page opens, so wait for it once.
      let voices = speechSynthesis.getVoices();
      if (!voices.length) {
        await new Promise((resolve) => {
          speechSynthesis.addEventListener('voiceschanged', resolve, { once: true });
          setTimeout(resolve, 1200);
        });
        voices = speechSynthesis.getVoices();
      }
      const prefix = voiceLang.slice(0, 2).toLowerCase();
      const voice = voices.find((v) => v.lang.replace('_', '-').toLowerCase() === voiceLang.toLowerCase())
        || voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
      // No voice for this language: stay quiet and let the app say so, instead of
      // reading Bengali text with an English voice (or silently doing nothing).
      if (!voice) return { played: false, hasVoice: false };
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voice.lang;
      u.voice = voice;
      speechSynthesis.speak(u);
      return { played: true, hasVoice: true };
    },
  };
})();
