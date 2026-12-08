/* =========================================================
   Bondhu app logic: screen switching, state, and wiring the
   buttons to js/api.js. No framework, no build step.
   ========================================================= */

(function () {
  const MOCK = window.BONDHU_MOCK;
  const API = window.BondhuAPI;
  const ICONS = window.BONDHU_ICONS;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
  const toBn = (n) => String(n).replace(/\d/g, (d) => BN_DIGITS[d]);

  /* ---------- State (lives only in memory: "nothing is saved") ---------- */
  const fresh = () => ({
    lang: 'bn',
    history: [],               // [{ id, q }]
    q: 0,                      // current health question 0..8
    answers: Array(MOCK.health.length).fill(null), // { value: 'yes'|'no'|'unsure', bn?, en? }
    askDetail: false,          // after "Yes": show the voice prompt
    spoken: '',                // what the worker said / typed (their language)
    english: '',               // AI English for the form
    particulars: MOCK.particulars.map((p) => ({ ...p })),
    dobFixed: true,
  });
  let state = fresh();

  const question = () => MOCK.health[state.q];
  const language = () => MOCK.languages.find((l) => l.code === state.lang) || MOCK.languages[0];
  const answeredCount = () => state.answers.filter(Boolean).length;

  // Summary screens (14, 16, 17) can be opened straight from the screen list,
  // so fall back to the demo answers (1–8 "No", 9 "Yes" with detail).
  function summaryAnswers() {
    return state.answers.map((a, i) => a || (i === MOCK.health.length - 1
      ? { value: 'yes', bn: MOCK.speech.full, en: MOCK.speech.english }
      : { value: 'no' }));
  }

  /* ---------- Values shown through data-bind / data-show ---------- */
  function view() {
    const q = question();
    const detail = summaryAnswers().find((a) => a.value === 'yes' && a.en);
    const flags = (state.dobFixed ? 1 : 0) + summaryAnswers().filter((a) => a.value === 'yes').length;
    return {
      langName: language().name,
      langEn: language().en,
      formTitle: MOCK.form.title,
      scannedDob: MOCK.cardScan.dob,
      healthStepBn: `স্বাস্থ্য · ${toBn(state.q + 1)}/${toBn(MOCK.health.length)}`,
      healthStepEn: `Health · ${state.q + 1} of ${MOCK.health.length}`,
      questionBn: q.qBn || `আপনার কি কখনো ${q.bn} হয়েছে?`,
      questionEn: q.qEn,
      hasMeaning: !!q.meaning,
      meaningBn: q.meaning ? q.meaning.bn : '',
      meaningEn: q.meaning ? q.meaning.en : '',
      askDetail: state.askDetail,
      followBn: q.followBn || 'কী হয়েছিল, কবে? নিজের ভাষায় বলুন।',
      followEn: q.followEn || 'What happened, and when? Say it in your own words.',
      livePartial: MOCK.speech.partial,
      spokenText: state.spoken || (detail && detail.bn) || MOCK.speech.full,
      englishText: state.english || (detail && detail.en) || MOCK.speech.english,
      dobFixed: state.dobFixed,
      hasDetail: !!detail,
      volunteerTitle: flags === 0 ? 'Nothing needs your eye' : `${flags} ${flags === 1 ? 'thing needs' : 'things need'} your eye`,
    };
  }

  /* ---------- Rendering ---------- */
  function renderIcons(root = document) {
    $$('[data-icon]', root).forEach((el) => {
      if (el.dataset.rendered) return;
      const make = ICONS[el.dataset.icon];
      if (make) { el.innerHTML = make(); el.dataset.rendered = '1'; }
    });
  }

  function renderKolams(screen) {
    $$('[data-kolam]', screen).forEach((el) => { el.innerHTML = window.bondhuKolam(+el.dataset.kolam); });
    $$('[data-kolam-live]', screen).forEach((el) => {
      const extra = +(el.dataset.kolamPlus || 0);
      el.innerHTML = window.bondhuKolam(Math.min(9, answeredCount() + extra));
      el.setAttribute('aria-label', `${answeredCount()} of 9 health questions answered`);
    });
  }

  function renderBindings(screen) {
    const v = view();
    $$('[data-bind]', screen).forEach((el) => {
      const val = v[el.dataset.bind];
      if (val !== undefined) el.textContent = val;
    });
    $$('[data-show]', screen).forEach((el) => {
      const key = el.dataset.show;
      const show = key.startsWith('!') ? !v[key.slice(1)] : !!v[key];
      el.hidden = !show;
      el.style.display = show ? '' : 'none';
    });
  }

  function renderLanguages() {
    const list = $('#lang-list');
    list.innerHTML = MOCK.languages.map((l) => `
      <div class="lang ${l.code === state.lang ? 'is-selected' : ''}" role="radio" tabindex="0"
           aria-checked="${l.code === state.lang}" data-lang="${l.code}">
        <span class="bi"><span class="bn ${l.cls}">${l.name}</span><span class="en fs-12">${l.en}</span></span>
        <button class="hear" data-action="hear-lang" data-lang="${l.code}" aria-label="Hear ${l.en}"><i class="icon" data-icon="vol"></i></button>
        <span class="dot bg-leaf tick"><i class="icon" data-icon="check" style="--size:18px"></i></span>
      </div>`).join('');
    renderIcons(list);
  }

  function renderDetails() {
    const list = $('#details-list');
    list.innerHTML = state.particulars.map((p, i) => `
      <div class="row ${p.fixed ? 'is-fixed' : ''}" data-index="${i}">
        <div class="bi label"><span class="head w-sb fs-14" style="line-height:1.2">${p.bn}</span><span class="en fs-11" style="line-height:1.25">${p.en}</span></div>
        <div class="value">${escapeHtml(p.value)}${p.fixed ? '<span class="w-sb fs-10 c-leaf" style="display:block;line-height:1.25">ঠিক করেছেন · Fixed by you</span>' : ''}</div>
        <button class="edit" data-action="edit-detail" data-index="${i}" aria-label="Edit ${p.en}"><i class="icon" data-icon="pencil" style="--size:16px"></i></button>
      </div>`).join('');
    renderIcons(list);
  }

  function renderYesNo() {
    const a = state.answers[state.q];
    $('#yesno').classList.toggle('is-compact', state.askDetail);
    $$('#yesno .tile').forEach((t) => {
      const chosen = state.askDetail ? t.dataset.value === 'yes' : (a && a.value === t.dataset.value);
      t.classList.toggle('is-chosen', !!chosen);
      t.setAttribute('aria-pressed', chosen ? 'true' : 'false');
    });
  }

  function renderAnswers() {
    const list = $('#answers-list');
    const answers = summaryAnswers();
    list.innerHTML = MOCK.health.map((q, i) => {
      const a = answers[i];
      const sub = a.value === 'yes' && q.key === 'operation' ? `${q.en} · ${MOCK.speech.shortEn}` : q.en;
      const chip = a.value === 'yes'
        ? '<span class="chip chip--yes"><i class="icon" data-icon="check" style="--size:13px"></i>হ্যাঁ · Yes</span>'
        : a.value === 'no'
          ? '<span class="chip"><i class="icon" data-icon="x" style="--size:13px"></i>না · No</span>'
          : '<span class="chip chip--sample">জানি না · Not sure</span>';
      return `
      <div class="row ${a.value === 'yes' ? 'is-yes' : ''}">
        <div class="bi"><span class="head w-sb fs-15" style="line-height:1.18">${q.bn}</span><span class="en fs-11" style="line-height:1.25">${sub}</span></div>
        ${chip}
        <button class="edit" data-action="edit-answer" data-index="${i}" aria-label="Change ${q.en}"><i class="icon" data-icon="pencil" style="--size:14px"></i></button>
      </div>`;
    }).join('');
    renderIcons(list);
  }

  function renderSheet() {
    const p = Object.fromEntries(state.particulars.map((x) => [x.key, x.value]));
    const answers = summaryAnswers();
    const tick = ICONS.check();
    const kv = (k, v) => `<div class="kv"><span>${k}</span><span>${escapeHtml(v)}</span></div>`;
    let html = `
      <h3>${MOCK.form.title}</h3>
      <p class="fs-10 c-ink6" style="font-size:9.5px;line-height:1.25">Answers prepared with Bondhu · sample data</p>
      <div class="bar">Part I&nbsp; Particulars of foreign worker</div>
      <div>${kv('Name', p.name)}${kv('Passport no.', p.passport)}${kv('Sex', p.sex)}${kv('Date of birth', p.dob)}${kv('Nationality', p.nationality)}${kv('Occupation', p.occupation)}${kv('Height / Weight', `${p.height}  /  ${p.weight}`)}</div>
      <div class="bar">Part II&nbsp; Medical history (declared by worker)</div>
      <div>
        <div class="q q--head"><span>Condition</span><span class="col">Yes</span><span class="col">No</span></div>`;
    MOCK.health.forEach((q, i) => {
      const a = answers[i];
      html += `<div class="q"><span>${i + 1}. ${q.en}</span>
        <span class="col">${a.value === 'yes' ? `<i class="icon" style="--size:12px">${tick}</i>` : (a.value === 'unsure' ? '?' : '')}</span>
        <span class="col">${a.value === 'no' ? `<i class="icon" style="--size:12px">${tick}</i>` : ''}</span></div>`;
    });
    answers.forEach((a, i) => {
      if (a.value === 'yes' && a.en) html += `<div class="detail" style="margin-top:2px">${i + 1}. Details: ${escapeHtml(a.en)}</div>`;
      if (a.value === 'unsure') html += `<div class="detail" style="margin-top:2px;background:var(--turmeric-100)">${i + 1}. Not sure: worker will tell the doctor.</div>`;
    });
    html += `</div><p style="font-size:9px;line-height:1.3;color:var(--ink-600)">Declaration: worker to sign the paper form in person. Copy answers exactly.</p>`;
    $('#answer-sheet').innerHTML = html;
  }

  function renderKeyboard() {
    const rows = [
      ['ক', 'খ', 'গ', 'ঘ', 'চ', 'ছ', 'জ', 'ট', 'ড', 'ত'],
      ['থ', 'দ', 'ধ', 'ন', 'প', 'ফ', 'ব', 'ভ', 'ম', 'য'],
      ['⇧', 'র', 'ল', 'শ', 'স', 'হ', 'া', 'ি', 'ে', '⌫'],
      ['১২৩', 'mic', ' ', '।', '↵'],
    ];
    const fn = new Set(['⇧', '⌫', '১২৩', 'mic', '↵']);
    $('#bn-keyboard').innerHTML = rows.map((r) => `<div class="krow">${r.map((k) => {
      const cls = ['key', fn.has(k) ? 'key--fn' : '', (k === '১২৩' || k === 'mic') ? 'key--wide' : '', k === ' ' ? 'key--space' : ''].join(' ');
      const label = k === 'mic' ? '<i class="icon" data-icon="mic" style="--size:18px"></i>' : k;
      return `<button class="${cls}" data-key="${k}" tabindex="-1">${label}</button>`;
    }).join('')}</div>`).join('');
    renderIcons($('#bn-keyboard'));
  }

  function render(screen) {
    renderKolams(screen);
    renderBindings(screen);
    const id = screen.dataset.screen;
    if (id === '01-language') renderLanguages();
    if (id === '06-details') renderDetails();
    if (id === '07-health') renderYesNo();
    if (id === '14-answers') renderAnswers();
    if (id === '16-sheet') renderSheet();
  }

  /* ---------- Navigation ---------- */
  function show(id) {
    const target = $(`.screen[data-screen="${id}"]`);
    if (!target) return console.warn('No screen', id);
    $$('.screen.is-active').forEach((s) => s.classList.remove('is-active'));
    target.classList.add('is-active');
    $('#toast').classList.remove('is-on');
    render(target);
    $$('#screen-list button').forEach((b) => b.classList.toggle('is-current', b.dataset.jump === id));
    const body = $('.body', target); if (body) body.scrollTop = 0;
    const focusable = $('h1, h2', target);
    if (focusable) { focusable.setAttribute('tabindex', '-1'); focusable.focus({ preventScroll: true }); }
  }

  function go(id, { replace = false } = {}) {
    if (replace) state.history.pop();
    state.history.push({ id, q: state.q, askDetail: state.askDetail });
    show(id);
  }

  function back() {
    if (state.history.length <= 1) return;
    state.history.pop();
    const prev = state.history[state.history.length - 1];
    state.q = prev.q;
    state.askDetail = prev.askDetail;
    show(prev.id);
  }

  /* ---------- Health flow ---------- */
  function nextQuestion() {
    state.askDetail = false;
    state.spoken = '';
    state.english = '';
    // continue with the first unanswered question, else the summary
    const next = state.answers.findIndex((a) => !a);
    if (next === -1) return go('14-answers');
    state.q = next;
    go('07-health');
  }

  async function translateAndReadBack() {
    go('10-thinking');
    const { english } = await API.toFormEnglish(question().key, state.spoken, state.lang);
    state.english = english;
    go('13-read-back', { replace: true });
  }

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), 2600);
  }

  async function say(text, btn) {
    if (btn) { btn.classList.add('is-playing'); setTimeout(() => btn.classList.remove('is-playing'), 1800); }
    const r = await API.speak(text, state.lang);
    if (!r.hasVoice) toast('Demo: no voice for this language on this device yet. Azure Text-to-Speech will read it aloud.');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------- Click handling (one listener for everything) ---------- */
  const actions = {
    listen: (el) => say(el.dataset.say, el),
    'listen-question': (el) => { const v = view(); say(`${v.questionBn} ${v.meaningBn}`, el); },
    'listen-spoken': (el) => say(view().spokenText, el),
    'read-details': (el) => say(state.particulars.map((p) => `${p.bn}: ${p.value}`).join('। '), el),
    'read-answers': (el) => say(MOCK.health.map((q, i) => `${q.bn}: ${summaryAnswers()[i].value === 'yes' ? 'হ্যাঁ' : 'না'}`).join('। '), el),
    'hear-lang': (el, e) => { e.stopPropagation(); const l = MOCK.languages.find((x) => x.code === el.dataset.lang); say(l.name, el); },

    'upload-form': () => $('#form-file').click(),
    'retake-form': () => toast('Demo: the camera would open here.'),

    'take-card-photo': async () => {
      toast('Reading your card…');
      const scan = await API.scanCard(null);
      go(scan.doubtful && scan.doubtful.includes('dob') ? '05-check-year' : '06-details');
    },
    'fix-year': () => {
      // Mock: the worker said "1996". Real version: record → API.transcribe → parse year.
      const dob = state.particulars.find((p) => p.key === 'dob');
      dob.value = MOCK.cardScan.dob.replace(/\d{4}$/, '1996');
      dob.fixed = true;
      state.dobFixed = true;
      go('06-details');
    },
    'edit-detail': (el) => {
      const i = +el.dataset.index;
      const valueEl = $(`#details-list .row[data-index="${i}"] .value`);
      const p = state.particulars[i];
      valueEl.innerHTML = `<input type="text" value="${escapeHtml(p.value)}" aria-label="${p.en}">`;
      const input = $('input', valueEl);
      input.focus(); input.select();
      const save = () => { p.value = input.value.trim() || p.value; renderDetails(); };
      input.addEventListener('blur', save, { once: true });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
    },
    'start-health': () => { state.q = 0; state.askDetail = false; nextQuestion(); },

    answer: (el) => {
      const value = el.dataset.value;
      if (value === 'yes') {
        state.askDetail = true;
        state.history[state.history.length - 1].askDetail = true;
        render($('.screen[data-screen="07-health"]'));
        return;
      }
      state.answers[state.q] = { value };
      nextQuestion();
    },
    'done-speaking': async () => {
      const { text } = await API.transcribe(null, state.lang);
      state.spoken = text;
      translateAndReadBack();
    },
    'typed-done': () => {
      state.spoken = $('#typed-answer').value.trim();
      if (!state.spoken) return toast('একটু লিখুন · Please type something');
      translateAndReadBack();
    },
    'confirm-detail': () => {
      state.answers[state.q] = { value: 'yes', bn: state.spoken, en: state.english };
      nextQuestion();
    },
    'edit-answer': (el) => {
      state.q = +el.dataset.index;
      state.answers[state.q] = null;
      state.askDetail = false;
      go('07-health');
    },

    print: () => window.print(),
    erase: () => {
      state = fresh();
      if ('speechSynthesis' in window) speechSynthesis.cancel();
      go('01-language');
      toast('সব মুছে গেছে · Everything erased');
    },
  };

  document.addEventListener('click', (e) => {
    const key = e.target.closest('[data-key]');
    if (key) return typeKey(key.dataset.key);

    const el = e.target.closest('[data-go], [data-back], [data-action], [data-lang], [data-jump]');
    if (!el) return;
    if (el.dataset.action && actions[el.dataset.action]) return actions[el.dataset.action](el, e);
    if (el.hasAttribute('data-back')) return back();
    if (el.dataset.go) return go(el.dataset.go);
    if (el.dataset.jump) { state.history = []; return go(el.dataset.jump); }
    if (el.dataset.lang) { state.lang = el.dataset.lang; renderLanguages(); }
  });

  document.addEventListener('keydown', (e) => {
    const lang = e.target.closest && e.target.closest('.lang[data-lang]');
    if (lang && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); state.lang = lang.dataset.lang; renderLanguages(); $(`.lang[data-lang="${state.lang}"]`).focus(); }
  });

  $('#form-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    toast('ফর্মটা পড়ছি… · Reading the form…');
    await API.recognizeForm(file);
    e.target.value = '';
    go('02b-scan-form');
  });

  function typeKey(k) {
    const ta = $('#typed-answer');
    if (k === '⌫') ta.value = ta.value.slice(0, -1);
    else if (k === '↵') actions['typed-done']();
    else if (k === 'mic') go('09-listening');
    else if (k === '⇧' || k === '১২৩') return;
    else ta.value += k;
  }

  /* ---------- Start ---------- */
  function buildScreenList() {
    $('#screen-list').innerHTML = $$('.screen').map((s) =>
      `<li><button data-jump="${s.dataset.screen}">${s.dataset.title}</button></li>`).join('');
  }

  renderIcons();
  renderKeyboard();
  buildScreenList();
  const start = (location.hash || '').slice(1);
  go($(`.screen[data-screen="${start}"]`) ? start : '01-language');

  API.checkBackend().then((ok) => console.info(ok
    ? '[Bondhu] Python backend found at /api/health.'
    : '[Bondhu] No backend (opened as a file, or server not running). Using mock data.'));
})();
