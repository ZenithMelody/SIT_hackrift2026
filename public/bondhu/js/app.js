/* =========================================================
   Bondhu app logic: screen switching, state, camera/upload
   form scanning, WIP prompts, step-by-step advisory guide,
   and all preserved prototype screens. No framework/build.
   ========================================================= */

(function () {
  const MOCK = window.BONDHU_MOCK;
  const API = window.BondhuAPI;
  const ICONS = window.BONDHU_ICONS;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
  const toBn = (n) => (state.lang === 'bn' ? String(n).replace(/\d/g, (d) => BN_DIGITS[d]) : String(n));

  const FIELD_TYPE_LABELS = {
    text: { bn: 'লিখুন', en: 'Text' },
    date: { bn: 'তারিখ', en: 'Date' },
    number: { bn: 'সংখ্যা', en: 'Number' },
    checkbox: { bn: 'টিক দিন', en: 'Checkbox' },
    choice: { bn: 'বেছে নিন', en: 'Choice' },
    signature: { bn: 'স্বাক্ষর', en: 'Signature' },
  };

  /* ---------- State (lives only in memory: "nothing is saved") ---------- */
  const fresh = () => ({
    lang: 'bn',
    nativeLang: 'bn',          // language of the app's own words: 'bn' or 'zh-Hans'
    languages: MOCK.languages.map((l) => ({ ...l })),
    history: [],               // [{ id, q }]

    // Merged prototype: form recognition + step-by-step advisory guide
    guide: null,               // active response from /api/recognize-form or /api/demo-form
    guideStep: 0,              // current step index in guide.steps
    showAllSteps: false,
    scanMode: 'supported',     // 'camera' | 'loading' | 'supported' | 'wip'
    wipInfo: null,             // { title, message }
    lastSource: { type: 'demo', key: 'medical', file: null },
    previewUrl: null,
    previewPdfName: null,

    // Answers given inside the guide: { [step_number]: { value, bn, en } }
    formAnswers: {},
    reviewNote: null,
    translating: false,
    pdf: { url: null, sample: false, error: null, busy: false },

    // Preserved Jet prototype state (screens 04–17)
    q: 0,                      // current health question 0..8
    answers: Array(MOCK.health.length).fill(null),
    askDetail: false,
    spoken: '',
    english: '',
    particulars: MOCK.particulars.map((p) => ({ ...p })),
    dobFixed: true,
  });

  let state = fresh();
  let cameraStream = null;

  const question = () => MOCK.health[state.q];
  const language = () => state.languages.find((l) => l.code === state.lang) || state.languages[0];
  const activeGuide = () => state.guide || MOCK.offlineGuides.medical;
  const answeredCount = () => state.answers.filter(Boolean).length;
  // The voice answers (screens 04–17) are written for the MOM medical form only.
  const voiceReady = () => (activeGuide().form_key || 'medical') === 'medical';

  /* ---------- Guide answers helpers ---------- */
  const guideSteps = () => activeGuide().steps || [];
  const ansKey = (step) => String(step.step_number);
  const answerFor = (step) => state.formAnswers[ansKey(step)] || null;
  const OPTION_BN = { male: 'পুরুষ', female: 'মহিলা', yes: 'হ্যাঁ', no: 'না', single: 'অবিবাহিত', married: 'বিবাহিত' };
  const LATIN_ONLY = /^[\x00-\x7f\u00a0-\u024f]*$/;

  // "If yes, give brief details" steps only matter when the Yes/No question before them is Yes.
  const isDetailStep = (step) => /if yes/i.test(step.label_en || '') || /\byes\.?$/i.test(step.depends_on_en || '');
  function isSkipped(idx) {
    const steps = guideSteps();
    const step = steps[idx];
    if (!step || !isDetailStep(step)) return false;
    for (let i = idx - 1; i >= 0; i--) {
      if (steps[i].field_type === 'checkbox') {
        const a = answerFor(steps[i]);
        return !(a && a.value === 'yes');
      }
    }
    return false;
  }
  function stepIndexFrom(idx, dir) {
    const steps = guideSteps();
    for (let i = idx + dir; i >= 0 && i < steps.length; i += dir) if (!isSkipped(i)) return i;
    return -1;
  }
  const toDMY = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.split('-').reverse().join('/') : iso || '');

  function prefillSampleAnswers(guide) {
    const sets = state.nativeLang === 'zh-Hans' ? MOCK.sampleAnswersZh : MOCK.sampleAnswers;
    const sample = (sets || {})[guide.form_key];
    if (!sample) return;
    (guide.steps || []).forEach((step) => {
      const s = sample[step.label_en];
      if (!s) return;
      const a = { value: s.value, bn: s.bn || '', en: s.en || '' };
      if (step.field_type === 'checkbox') { a.bn = s.value; a.en = s.value === 'yes' ? 'Yes' : 'No'; }
      state.formAnswers[ansKey(step)] = a;
    });
  }

  function summaryAnswers() {
    return state.answers.map((a, i) => a || (i === MOCK.health.length - 1
      ? { value: 'yes', bn: MOCK.speech.full, en: MOCK.speech.english }
      : { value: 'no' }));
  }

  /* ---------- Values shown through data-bind / data-show ---------- */
  function view() {
    const q = question();
    const g = activeGuide();
    const isBn = state.lang !== 'en'; // native language (Bengali or Chinese)
    const totalSteps = Math.max(1, (g.steps || []).length);
    const stepNum = Math.min(totalSteps, state.guideStep + 1);
    const detail = summaryAnswers().find((a) => a.value === 'yes' && a.en);
    const flags = (state.dobFixed ? 1 : 0) + summaryAnswers().filter((a) => a.value === 'yes').length;

    const formTitle = isBn ? (g.form_title_translated || g.form_title_en) : g.form_title_en;
    const formSubtitle = `${g.issuer || 'MOM'} · ${
      isBn
        ? `${toBn(g.worker_step_count)}টি ধাপ আপনার, ${toBn(g.skip_field_count)}টি অংশ বাদ দিন`
        : `${g.worker_step_count} steps for you, ${g.skip_field_count} non-applicant items to skip`
    }`;

    return {
      langName: language().name,
      langEn: language().en,
      formTitle,
      formSubtitle,
      formShortBn: g.display_name_bn || g.display_name_en,
      formShortEn: g.display_name_en || g.form_title_en,
      yourPartHeadBn: isBn
        ? `${toBn(g.worker_step_count)}টি ধাপ আপনার জন্য`
        : `${g.worker_step_count} steps for you to fill`,
      yourPartHeadEn: `${g.worker_step_count} steps for you · ${g.skip_field_count > 0 ? 'skip the rest' : 'follow in order'}`,
      formTipBn: isBn ? (g.tip_translated || g.tip_en) : g.tip_en,
      formTipEn: g.tip_en,
      guideStepBn: isBn ? `ধাপ ${toBn(stepNum)} / ${toBn(totalSteps)}` : `Step ${stepNum} of ${totalSteps}`,
      guideStepEn: `Step ${stepNum} of ${totalSteps}`,
      advisoryBn: isBn ? (g.advisory_notice_translated || g.advisory_notice_en) : g.advisory_notice_en,
      advisoryEn: g.advisory_notice_en,
      voiceReady: voiceReady(),

      // Preserved bindings for screens 05–17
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

  /* ---------- Camera lifecycle ---------- */
  function stopCamera() {
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      cameraStream = null;
    }
    const video = $('#form-camera');
    if (video) {
      video.srcObject = null;
      video.hidden = true;
    }
  }

  function clearPreview() {
    if (state.previewUrl) {
      URL.revokeObjectURL(state.previewUrl);
      state.previewUrl = null;
    }
    state.previewPdfName = null;
  }

  function setPreviewForFile(file) {
    clearPreview();
    if (!file) return;
    if ((file.type || '').startsWith('image/') || /\.(png|jpe?g)$/i.test(file.name || '')) {
      state.previewUrl = URL.createObjectURL(file);
    } else {
      state.previewPdfName = file.name || 'form.pdf';
    }
  }

  async function startFormCamera() {
    stopCamera();
    clearPreview();
    state.scanMode = 'camera';
    go('02b-scan-form');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('Camera preview unavailable — choose or capture a photo instead.');
      $('#camera-file').click();
      return;
    }

    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      const video = $('#form-camera');
      video.srcObject = cameraStream;
      video.hidden = false;
      $('#form-mock-preview').hidden = true;
      $('#form-preview').hidden = true;
      $('#form-pdf-badge').hidden = true;
    } catch {
      toast('Could not open live camera — opening photo picker instead.');
      $('#camera-file').click();
    }
  }

  async function captureCameraFrame() {
    const video = $('#form-camera');
    if (!cameraStream || !video || !video.videoWidth) {
      $('#camera-file').click();
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    stopCamera();
    if (!blob) {
      toast('Could not capture image. Please try again.');
      return;
    }
    const file = new File([blob], 'captured_form.jpg', { type: 'image/jpeg' });
    await processUploadedForm(file);
  }

  /* ---------- Form recognition & demo loading ---------- */
  async function processUploadedForm(file) {
    stopCamera();
    setPreviewForFile(file);
    state.lastSource = { type: 'file', key: null, file };
    state.scanMode = 'loading';
    state.wipInfo = null;
    go('02b-scan-form');

    try {
      const result = await API.recognizeForm(file, state.lang);
      handleRecognitionResult(result);
    } catch (err) {
      state.scanMode = 'wip';
      state.wipInfo = {
        kind: 'error',
        title: 'Could not read form',
        message: err.message || 'Please check that the backend is running and try again.',
      };
      renderScanScreen();
    }
  }

  async function loadDemoForm(formKey) {
    stopCamera();
    clearPreview();
    state.lastSource = { type: 'demo', key: formKey, file: null };
    state.scanMode = 'loading';
    state.wipInfo = null;
    go('02b-scan-form');

    try {
      const result = await API.getDemoForm(formKey, state.lang);
      handleRecognitionResult(result);
    } catch (err) {
      state.scanMode = 'wip';
      state.wipInfo = {
        kind: 'error',
        title: 'Demo form unavailable',
        message: err.message || 'Could not load demo form.',
      };
      renderScanScreen();
    }
  }

  function handleRecognitionResult(result) {
    if (result && result.wip) {
      state.scanMode = 'wip';
      state.wipInfo = {
        title: result.form_title_en
          ? `Detected: ${result.form_title_en}`
          : 'Work in progress (WIP)',
        message: result.message || 'This form is not supported yet (WIP). Currently supported: Medical Examination and Visit Pass forms.',
      };
      renderScanScreen();
      return;
    }

    const sameForm = state.guide && state.guide.form_key === result.form_key;
    state.guide = result;
    state.guideStep = 0;
    state.showAllSteps = false;
    state.scanMode = 'supported';
    if (!sameForm || state.lastSource.type === 'file') state.formAnswers = {};
    if (state.lastSource.type === 'demo' && !Object.keys(state.formAnswers).length) prefillSampleAnswers(result);
    render($('.screen[data-screen="02b-scan-form"]'));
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
    list.innerHTML = state.languages.map((l) => {
      const isWip = l.status === 'wip';
      const selected = !isWip && l.code === state.lang;
      const fontCls = l.cls || l.font_class || '';
      return `
      <div class="lang ${selected ? 'is-selected' : ''} ${isWip ? 'is-wip' : ''}" role="radio" tabindex="0"
           aria-checked="${selected}" data-lang="${l.code}" data-status="${l.status || 'active'}">
        <span class="bi"><span class="bn ${fontCls}">${l.name}</span><span class="en fs-12">${l.en}</span></span>
        ${isWip
          ? '<span class="wip-pill">WIP</span>'
          : `<button class="hear" data-action="hear-lang" data-lang="${l.code}" aria-label="Hear ${l.en}"><i class="icon" data-icon="vol"></i></button>
             <span class="dot bg-leaf tick"><i class="icon" data-icon="check" style="--size:18px"></i></span>`}
      </div>`;
    }).join('');
    renderIcons(list);
  }

  function renderScanScreen() {
    const mockEl = $('#form-mock-preview');
    const videoEl = $('#form-camera');
    const imgEl = $('#form-preview');
    const pdfEl = $('#form-pdf-badge');
    const camControls = $('#scan-camera-controls');
    const resultSheet = $('#scan-result-sheet');

    if (state.scanMode === 'camera') {
      camControls.hidden = false;
      resultSheet.hidden = true;
      mockEl.hidden = !!cameraStream;
      imgEl.hidden = true;
      pdfEl.hidden = true;
      return;
    }

    camControls.hidden = true;
    resultSheet.hidden = false;
    videoEl.hidden = true;

    if (state.previewUrl) {
      mockEl.hidden = true;
      pdfEl.hidden = true;
      imgEl.src = state.previewUrl;
      imgEl.hidden = false;
    } else if (state.previewPdfName) {
      mockEl.hidden = true;
      imgEl.hidden = true;
      $('#form-pdf-name').textContent = state.previewPdfName;
      pdfEl.hidden = false;
    } else {
      mockEl.hidden = false;
      imgEl.hidden = true;
      pdfEl.hidden = true;
    }

    $('#scan-loading').hidden = state.scanMode !== 'loading';
    $('.viewfinder--form').classList.toggle('is-reading', state.scanMode === 'loading');
    $('#scan-supported').hidden = state.scanMode !== 'supported';
    $('#scan-wip').hidden = state.scanMode !== 'wip';

    if (state.scanMode === 'wip' && state.wipInfo) {
      $('#scan-wip-title').textContent = state.wipInfo.title;
      $('#scan-wip-msg').textContent = state.wipInfo.message;
      const isError = state.wipInfo.kind === 'error';
      $('#scan-wip-head-bn').textContent = isError ? 'ফর্মটি পড়া যায়নি' : 'এই ফর্মটি এখনো তৈরি হচ্ছে (WIP)';
      $('#scan-wip-head-en').textContent = isError ? "Couldn't read the form" : 'Form not supported yet (WIP)';
    }
  }

  function renderYourPart() {
    const g = activeGuide();
    const isBn = state.lang !== 'en'; // native language (Bengali or Chinese)
    const list = $('#parts-list');
    const sections = g.sections || [];

    list.innerHTML = sections.map((sec, idx) => {
      const numLabel = isBn ? toBn(idx + 1) : String(idx + 1);
      const mainTitle = isBn ? (sec.name_translated || sec.name_en) : sec.name_en;
      const countText = sec.is_skip
        ? (isBn ? (g.skip_label_translated || g.skip_label_en) : g.skip_label_en)
        : (isBn ? `${toBn(sec.field_count)}টি ধাপ · ${sec.field_count} steps` : `${sec.field_count} steps to fill`);
      return `
      <div class="part ${sec.is_skip ? 'part--doctor' : ''}">
        <span class="num">${numLabel}</span>
        <div class="bi">
          <p class="head w-sb fs-15" style="line-height:1.25">${escapeHtml(mainTitle)}</p>
          ${isBn && sec.name_translated !== sec.name_en ? `<p class="en fs-11">${escapeHtml(sec.name_en)}</p>` : ''}
          <p class="w-sb fs-12 ${sec.is_skip ? 'c-ink6' : 'c-leaf'} lh-135">${escapeHtml(countText)}</p>
        </div>
        <span class="dot ${sec.is_skip ? 'bg-white' : 'bg-leaf1'}" style="--d:28px">
          <i class="icon" data-icon="${sec.is_skip ? 'steth' : 'check'}" style="--size:16px"></i>
        </span>
      </div>`;
    }).join('');
    renderIcons(list);
  }

  function renderGuideScreen() {
    const g = activeGuide();
    const steps = g.steps || [];
    if (!steps.length) return;

    const isBn = state.lang !== 'en'; // native language (Bengali or Chinese)
    state.guideStep = Math.max(0, Math.min(state.guideStep, steps.length - 1));
    const step = steps[state.guideStep];

    // Progress bar
    const pct = Math.round(((state.guideStep + 1) / steps.length) * 100);
    $('#guide-progress-fill').style.width = `${pct}%`;

    // Transparent Azure fallback note (shown only if Azure key wasn't configured yet)
    const noteEl = $('#guide-translation-note');
    if (isBn && g.translation_note) {
      noteEl.hidden = false;
      $('#guide-translation-note-text').textContent = g.translation_note;
    } else {
      noteEl.hidden = true;
    }

    // Current step card
    const typeMeta = FIELD_TYPE_LABELS[step.field_type] || { bn: step.field_type, en: step.field_type };
    $('#guide-section-pill').textContent = isBn
      ? (step.section_translated || step.section_en)
      : step.section_en;
    $('#guide-type-pill').textContent = isBn ? `${typeMeta.bn} · ${typeMeta.en}` : typeMeta.en;

    const mainLabel = isBn ? (step.label_translated || step.label_en) : step.label_en;
    const stepPrefix = isBn
      ? `ধাপ ${toBn(step.step_number)}: `
      : `Step ${step.step_number}: `;
    $('#guide-label-main').textContent = `${stepPrefix}${mainLabel}`;

    const enLabelEl = $('#guide-label-en');
    enLabelEl.textContent = `Step ${step.step_number}: ${step.label_en}`;
    enLabelEl.hidden = !isBn;

    $('#guide-instr-main').textContent = isBn
      ? (step.instruction_translated || step.instruction_en)
      : step.instruction_en;

    const enInstrEl = $('#guide-instr-en');
    enInstrEl.textContent = step.instruction_en;
    enInstrEl.hidden = !isBn;

    // Conditional notice (depends_on)
    const condBox = $('#guide-cond-box');
    if (step.depends_on_en) {
      condBox.hidden = false;
      $('#guide-cond-main').textContent = isBn
        ? `শর্ত: ${step.depends_on_translated || step.depends_on_en}`
        : `Condition: ${step.depends_on_en}`;
      const condEn = $('#guide-cond-en');
      condEn.textContent = `Only if: ${step.depends_on_en}`;
      condEn.hidden = !isBn;
    } else {
      condBox.hidden = true;
    }

    // Exact source text printed on the paper/PDF form
    const srcBox = $('#guide-source-box');
    if (step.source_text) {
      srcBox.hidden = false;
      $('#guide-source-text').textContent = step.source_text.replace(/[\ue000-\uf8ff\u25a1\u2610]/g, '').trim();
    } else {
      srcBox.hidden = true;
    }

    // Prev / Next button states
    const prevBtn = $('#guide-prev-btn');
    const nextBtn = $('#guide-next-btn');
    prevBtn.disabled = state.guideStep === 0;
    prevBtn.style.opacity = state.guideStep === 0 ? '0.45' : '1';
    const isLast = stepIndexFrom(state.guideStep, 1) === -1;
    nextBtn.innerHTML = !isLast
      ? '<span class="bn">পরের ধাপ →</span><span class="en">Next step</span>'
      : '<span class="bn">উত্তর দেখি</span><span class="en">Check answers →</span>';
    prevBtn.disabled = stepIndexFrom(state.guideStep, -1) === -1;
    prevBtn.style.opacity = prevBtn.disabled ? '0.45' : '1';

    renderAnswerArea(step);

    // All steps overview list
    const toggleBtn = $('#guide-toggle-all-btn');
    toggleBtn.innerHTML = state.showAllSteps
      ? '<span class="bn">তালিকা লুকান</span><span class="en">Hide full list</span>'
      : `<span class="bn">সব ${toBn(steps.length)}টি ধাপ একসাথে দেখুন</span><span class="en">Show all ${steps.length} steps</span>`;

    const allList = $('#guide-all-list');
    allList.hidden = !state.showAllSteps;
    if (state.showAllSteps) {
      allList.innerHTML = steps.map((s, idx) => {
        const sLabel = isBn ? (s.label_translated || s.label_en) : s.label_en;
        const sInstr = isBn ? (s.instruction_translated || s.instruction_en) : s.instruction_en;
        return `
        <button class="guide-item ${idx === state.guideStep ? 'is-current' : ''}" data-action="jump-guide-step" data-index="${idx}" ${isSkipped(idx) ? 'hidden' : ''}>
          <span class="guide-item__num">${isBn ? toBn(s.step_number) : s.step_number}</span>
          <span class="bi">
            <span class="head w-sb fs-14 lh-125">${escapeHtml(sLabel)}</span>
            ${isBn ? `<span class="en fs-11">${escapeHtml(s.label_en)}</span>` : ''}
            <span class="fs-12 c-ink6 lh-135">${escapeHtml(sInstr)}</span>
          </span>
        </button>`;
      }).join('');
    }

    // Skip sections reminder
    const skipBox = $('#guide-skip-reminder');
    if (g.skip_field_count > 0) {
      skipBox.hidden = false;
      $('#guide-skip-main').textContent = isBn
        ? (g.skip_label_translated || g.skip_label_en)
        : g.skip_label_en;
      const skipEn = $('#guide-skip-en');
      skipEn.textContent = `${g.skip_field_count} non-applicant fields to leave blank`;
      skipEn.hidden = !isBn;
    } else {
      skipBox.hidden = true;
    }
  }

  /* ---------- Answer area for one guide step ---------- */
  function renderAnswerArea(step) {
    const box = $('#guide-answer');
    if (!box) return;
    const a = answerFor(step) || {};
    const t = step.field_type;
    const options = step.options || [];
    const hint = '<p class="answer-hint">মাইক চাপুন ও বাংলায় বলুন, বা লিখুন · Tap the mic and speak, or type</p>';
    let html = '';

    if (t === 'signature') {
      html = `<div class="answer-note"><span style="font-size:18px">✍</span><div class="bi"><p class="w-sb">নিজে হাতে সই করবেন। বন্ধু এটা ফাঁকা রাখবে।</p><p class="en fs-11">You will sign this yourself, by hand. Bondhu leaves it blank.</p></div></div>`;
    } else if (t === 'checkbox') {
      const yn = (v, bn, en, icon) => `
        <button class="tile ${a.value === v ? 'is-chosen' : ''}" data-action="pick-answer" data-value="${v}" aria-pressed="${a.value === v}">
          <span class="dot"><i class="icon" data-icon="${icon}"></i></span>
          <span class="bi bi--center"><span class="bn">${bn}</span><span class="en fs-12">${en}</span></span>
        </button>`;
      html = `<div class="yesno">${yn('yes', 'হ্যাঁ', 'Yes', 'check')}${yn('no', 'না', 'No', 'x')}</div>`;
    } else if (t === 'choice' && options.length) {
      html = `<div class="answer-options">${options.map((o) => {
        const bn = OPTION_BN[o.toLowerCase()];
        return `<button class="answer-option ${a.value === o ? 'is-chosen' : ''}" data-action="pick-answer" data-value="${escapeHtml(o)}">${bn ? `${bn}<span class="en fs-12" style="font-family:var(--font-body);font-weight:400">${escapeHtml(o)}</span>` : escapeHtml(o)}</button>`;
      }).join('')}</div>`;
    } else if (t === 'date') {
      html = `<label class="answer-input"><input type="date" data-answer-input value="${escapeHtml(a.value || '')}" aria-label="${escapeHtml(step.label_en)}"></label>`;
    } else {
      const field = t === 'number'
        ? `<input type="text" inputmode="decimal" data-answer-input value="${escapeHtml(a.bn || '')}" placeholder="যেমন ১৭০ · e.g. 170" aria-label="${escapeHtml(step.label_en)}">`
        : `<textarea rows="2" data-answer-input placeholder="এখানে উত্তর · Your answer" aria-label="${escapeHtml(step.label_en)}">${escapeHtml(a.bn || '')}</textarea>`;
      html = `<div class="answer-input">${field}
          <button class="answer-mic ${listening ? 'is-listening' : ''}" data-action="answer-mic" aria-label="Speak your answer"><i class="icon" data-icon="mic"></i></button>
        </div>${hint}`;
    }
    if (a.en && t !== 'checkbox' && t !== 'signature' && a.en !== a.bn) {
      html += `<p class="answer-en">ফর্মে ইংরেজিতে · On the form: <b>${escapeHtml(a.en)}</b></p>`;
    }
    box.innerHTML = html;
    renderIcons(box);
  }

  /* ---------- 03c Check answers ---------- */
  function reviewSteps() {
    return guideSteps().map((step, idx) => ({ step, idx })).filter(({ idx }) => !isSkipped(idx));
  }

  function renderReview() {
    const list = $('#review-list');
    const isBn = state.lang !== 'en'; // native language (Bengali or Chinese)
    let section = null;
    let html = '';
    reviewSteps().forEach(({ step, idx }) => {
      if (step.section_en !== section) {
        section = step.section_en;
        html += `<p class="review-section">${escapeHtml(isBn ? (step.section_translated || section) : section)}</p>`;
      }
      const a = answerFor(step) || {};
      const label = isBn ? (step.label_translated || step.label_en) : step.label_en;
      let body;
      let empty = false;
      if (step.field_type === 'signature') {
        body = '<span class="chip chip--sample">✍ নিজে হাতে সই · Sign by hand</span>';
      } else if (step.field_type === 'checkbox') {
        empty = !a.value;
        body = a.value === 'yes'
          ? '<span class="chip chip--yes">হ্যাঁ · Yes</span>'
          : a.value === 'no' ? '<span class="chip">না · No</span>' : '<span class="review-bn">উত্তর দেওয়া হয়নি · Not answered yet</span>';
      } else {
        empty = !(a.en || a.bn);
        const needsEnglish = !empty && !state.translating && !LATIN_ONLY.test(a.en || a.bn || '');
        if (needsEnglish) empty = true;
        const bnLine = a.bn && a.bn !== a.en && step.field_type !== 'date' ? `<span class="review-bn">${escapeHtml(a.bn)}</span>` : '';
        body = empty
          ? '<span class="review-bn">উত্তর দেওয়া হয়নি · Not answered yet</span>'
          : (() => {
            const val = escapeHtml(a.en || (state.translating ? '…' : a.bn || ''));
            const aria = `aria-label="English answer for ${escapeHtml(step.label_en)}"`;
            const warn = needsEnglish ? '<span class="review-bn" style="color:var(--kumkum-600)">ইংরেজিতে লিখুন · Please type this in English</span>' : '';
            return warn + ((a.en || a.bn || '').length > 28
              ? `${bnLine}<textarea class="review-en" rows="2" data-review-en="${ansKey(step)}" ${aria}>${val}</textarea>`
              : `${bnLine}<input class="review-en" data-review-en="${ansKey(step)}" value="${val}" ${aria}>`);
          })();
      }
      html += `
        <div class="review-row ${empty ? 'is-empty' : ''}">
          <p class="review-q">${escapeHtml(label)}${isBn && label !== step.label_en ? `<span class="en">${escapeHtml(step.label_en)}</span>` : ''}</p>
          <div class="review-a">${body}</div>
          ${step.field_type === 'signature' ? '' : `<button class="edit" data-action="jump-to-step" data-index="${idx}" aria-label="Change ${escapeHtml(step.label_en)}"><i class="icon" data-icon="pencil" style="--size:14px"></i></button>`}
        </div>`;
    });
    list.innerHTML = html;
    renderIcons(list);
    const note = $('#review-note');
    note.hidden = !state.reviewNote;
    $('#review-note-text').textContent = state.reviewNote || '';
  }

  async function translatePending() {
    const pending = reviewSteps()
      .map(({ step }) => ({ step, a: answerFor(step) }))
      .filter(({ a }) => a && a.bn && !a.en && a.value === 'text');
    if (!pending.length) return;
    state.translating = true;
    state.reviewNote = 'অনুবাদ হচ্ছে… · Translating your answers to English…';
    renderReview();
    try {
      const res = await API.translateAnswers(pending.map(({ step, a }) => ({
        id: ansKey(step), text: a.bn, field_type: step.field_type,
      })), state.lang);
      (res.items || []).forEach((it) => {
        const a = state.formAnswers[it.id];
        if (a && !a.en) a.en = it.english;
      });
      state.reviewNote = res.note || null;
    } catch (err) {
      state.reviewNote = `Could not translate right now: ${err.message}. You can type the English yourself below.`;
    }
    state.translating = false;
    if ($('.screen[data-screen="03c-review"]').classList.contains('is-active')) renderReview();
  }

  /* ---------- 03d Filled form ---------- */
  function formItems() {
    return reviewSteps().map(({ step }) => {
      const a = answerFor(step) || {};
      return {
        step_number: step.step_number,
        field_order: step.field_order,
        section_en: step.section_en,
        label_en: step.label_en,
        field_type: step.field_type,
        source_text: step.source_text || '',
        value: a.value || '',
        answer_en: a.en || (a.bn && LATIN_ONLY.test(a.bn) ? a.bn : '') || '',
      };
    });
  }

  function renderFilled() {
    const p = state.pdf;
    $('#pdf-loading').hidden = !p.busy;
    $('#pdf-view').hidden = p.busy || !p.url;
    $('#pdf-error').hidden = !p.error;
    $('#pdf-error-text').textContent = p.error || '';
    const open = $('#pdf-open');
    const save = $('#pdf-save');
    [open, save].forEach((el) => {
      el.setAttribute('aria-disabled', p.url ? 'false' : 'true');
      if (p.url) el.href = p.url; else el.removeAttribute('href');
    });
    const key = (activeGuide().form_key || 'form');
    save.setAttribute('download', `bondhu-filled-${key}.pdf`);
    $('#filled-title-bn').textContent = p.sample ? 'নমুনা ফর্ম (অফলাইন)' : 'আপনার ফর্ম তৈরি';
    $('#filled-title-en').textContent = p.sample ? 'Sample filled form (offline demo)' : 'Your form is ready, in English';
  }

  async function makePdf() {
    // make sure every answer has English first
    await translatePending();
    if (state.pdf.url && state.pdf.url.startsWith('blob:')) URL.revokeObjectURL(state.pdf.url);
    state.pdf = { url: null, sample: false, error: null, busy: true };
    go('03d-filled');
    try {
      const g = activeGuide();
      const src = state.lastSource;
      const res = await API.fillForm({
        file: src.type === 'file' ? src.file : null,
        formKey: g.form_key || src.key,
        title: g.form_title_en,
        items: formItems(),
        lang: state.nativeLang,
      });
      state.pdf = { url: res.url, sample: !!res.sample, error: null, busy: false };
      $('#pdf-view').src = res.url;
    } catch (err) {
      state.pdf = { url: null, sample: false, error: err.message || 'Please try again.', busy: false };
    }
    if ($('.screen[data-screen="03d-filled"]').classList.contains('is-active')) renderFilled();
  }

  /* ---------- Voice answer (mic inside a guide step) ---------- */
  let listening = null; // stop() function while the mic is on
  function stopListening() {
    if (listening) { try { listening(); } catch {} listening = null; }
    const mic = $('.answer-mic'); if (mic) mic.classList.remove('is-listening');
  }
  function toggleMic(btn) {
    if (listening) return stopListening();
    const step = guideSteps()[state.guideStep];
    const input = $('#guide-answer [data-answer-input]');
    if (!step || !input) return;
    const before = input.value ? `${input.value.trim()} ` : '';
    try {
      listening = API.listen(state.lang, (text) => {
        input.value = before + text;
        saveTyped(step, input.value);
      }, (err) => {
        listening = null;
        btn.classList.remove('is-listening');
        if (err === 'not-allowed' || err === 'service-not-allowed') toast('মাইকের অনুমতি দিন · Please allow the microphone');
        else if (err === 'network') toast('ভয়েসের জন্য ইন্টারনেট লাগবে · Voice needs internet. Please type instead.');
        else if (err && err !== 'no-speech' && err !== 'aborted') toast(`Voice stopped (${err}). You can type instead.`);
      });
      btn.classList.add('is-listening');
    } catch {
      toast('এই ব্রাউজারে ভয়েস নেই — Chrome বা Edge ব্যবহার করুন, অথবা লিখুন · Voice typing needs Chrome or Edge. Please type instead.');
    }
  }

  function saveTyped(step, value) {
    const prev = answerFor(step) || {};
    const bn = value.trim();
    if (step.field_type === 'date') {
      state.formAnswers[ansKey(step)] = { value: bn, bn, en: toDMY(bn) };
    } else {
      state.formAnswers[ansKey(step)] = { value: 'text', bn, en: prev.bn === bn ? prev.en : '' };
    }
    const enLine = $('#guide-answer .answer-en');
    if (enLine && !state.formAnswers[ansKey(step)].en) enLine.remove();
  }

  /* ---------- Preserved Jet renders (screens 06–17) ---------- */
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
    if (id === '02b-scan-form') renderScanScreen();
    if (id === '03-your-part') renderYourPart();
    if (id === '03b-guide') renderGuideScreen();
    if (id === '03c-review') { renderReview(); translatePending(); }
    if (id === '03d-filled') renderFilled();
    if (id === '06-details') renderDetails();
    if (id === '07-health') renderYesNo();
    if (id === '14-answers') renderAnswers();
    if (id === '16-sheet') renderSheet();
  }

  /* ---------- Navigation ---------- */
  function show(id) {
    if (id !== '02b-scan-form') stopCamera();
    stopListening();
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

  /* ---------- Language selection with WIP handling ---------- */
  function selectLanguage(code) {
    const langObj = state.languages.find((l) => l.code === code);
    if (!langObj) return;
    const wipNote = $('#lang-wip-note');

    if (langObj.status === 'wip') {
      if (wipNote) {
        wipNote.hidden = false;
        $('#lang-wip-title').textContent = `${langObj.en} (${langObj.name}) — Work in progress (WIP)`;
        $('#lang-wip-body').textContent = 'For now, Bengali, Mandarin and English are available. Other languages will be enabled in a future update.';
      }
      toast(`${langObj.en} is a WIP — please select Bengali, Mandarin or English for now.`);
      return;
    }

    if (wipNote) wipNote.hidden = true;
    state.lang = code;
    if (code !== 'en') state.nativeLang = code;
    applyUiLanguage();
    renderLanguages();
  }

  /* ---------- App words in Bengali or Chinese ----------
     The HTML is written in Bengali. For 中文, every Bengali text on screen is
     swapped for Chinese from js/i18n-zh.js (and swapped back for বাংলা). */
  const I18N_ATTRS = ['data-say', 'placeholder', 'aria-label', 'title'];
  const HAS_BN = /[\u0980-\u09ff]/;
  const uiZh = () => state.nativeLang === 'zh-Hans' && typeof window.zhText === 'function';
  const skipI18n = (node) => {
    const el = node.nodeType === 1 ? node : node.parentElement;
    return !el || !!el.closest('[data-no-i18n], script, style, .keyboard');
  };

  function translateNode(node) {
    if (skipI18n(node)) return;
    if (node.nodeType === 3) {
      if (HAS_BN.test(node.nodeValue) || window.BONDHU_ZH_EN[node.nodeValue.trim()]) {
        const zh = window.zhText(node.nodeValue);
        if (zh !== node.nodeValue) { node.__bn = node.nodeValue; node.nodeValue = zh; }
      }
      return;
    }
    if (node.nodeType !== 1) return;
    I18N_ATTRS.forEach((a) => {
      const v = node.getAttribute(a);
      if (v && HAS_BN.test(v)) {
        node.__bnAttr = node.__bnAttr || {};
        node.__bnAttr[a] = v;
        node.setAttribute(a, window.zhText(v));
      }
    });
    if (node.tagName === 'TEXTAREA' || node.tagName === 'INPUT') return; // never change what the worker typed
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n = walker.nextNode();
    while (n) { if (n !== node) translateNode(n); n = walker.nextNode(); }
  }

  function restoreBengali(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n = walker.currentNode;
    while (n) {
      if (n.nodeType === 3 && n.__bn !== undefined) { n.nodeValue = n.__bn; delete n.__bn; }
      if (n.nodeType === 1 && n.__bnAttr) { Object.entries(n.__bnAttr).forEach(([a, v]) => n.setAttribute(a, v)); delete n.__bnAttr; }
      n = walker.nextNode();
    }
  }

  function applyUiLanguage() {
    const zh = state.nativeLang === 'zh-Hans';
    document.documentElement.lang = zh ? 'zh-Hans' : 'bn';
    if (zh) translateNode(document.body); else restoreBengali(document.body);
    const active = $('.screen.is-active');
    if (active) render(active);
  }

  // Anything the app draws later (screens, lists, toasts) is translated as it appears.
  new MutationObserver((records) => {
    if (!uiZh()) return;
    records.forEach((r) => {
      if (r.type === 'characterData') translateNode(r.target);
      else if (r.type === 'attributes') translateNode(r.target);
      else r.addedNodes.forEach((n) => translateNode(n));
    });
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: I18N_ATTRS });

  async function toggleGuideLanguage() {
    state.lang = state.lang === 'en' ? state.nativeLang : 'en';
    const currentStep = state.guideStep;
    toast(state.lang !== 'en' ? 'বাংলায় অনুবাদ হচ্ছে… · Translating to Bengali…' : 'Switching to English…');

    try {
      let result;
      if (state.lastSource.type === 'file' && state.lastSource.file) {
        result = await API.recognizeForm(state.lastSource.file, state.lang);
      } else {
        const key = (state.guide && state.guide.form_key) || state.lastSource.key || 'medical';
        result = await API.getDemoForm(key, state.lang);
      }
      if (result && !result.wip) {
        state.guide = result;
        state.guideStep = Math.min(currentStep, Math.max(0, (result.steps || []).length - 1));
      }
    } catch (err) {
      toast(err.message || 'Could not switch language.');
    }
    render($('.screen[data-screen="03b-guide"]'));
  }

  /* ---------- Health flow (preserved) ---------- */
  function startVoice() {
    state.q = 0;
    state.askDetail = false;
    state.answers = Array(MOCK.health.length).fill(null);
    state.spoken = '';
    state.english = '';
    go('04-scan-card');
  }

  function nextQuestion() {
    state.askDetail = false;
    state.spoken = '';
    state.english = '';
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

  /* ---------- Toast & Speech ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), 2800);
  }

  async function say(text, btn, lang = state.lang) {
    if (btn) { btn.classList.add('is-playing'); setTimeout(() => btn.classList.remove('is-playing'), 1800); }
    if (lang === 'zh-Hans' && window.zhText) text = window.zhText(text);
    const r = await API.speak(text, lang);
    if (!r.hasVoice) {
      toast(lang === 'bn'
        ? 'এই কম্পিউটারে বাংলা কণ্ঠ নেই · This computer has no Bengali voice installed'
        : lang === 'zh-Hans'
          ? '这台电脑没有华语语音 · This computer has no Mandarin voice installed'
          : 'This computer has no voice for this language');
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------- Click handling (one listener for everything) ---------- */
  const actions = {
    listen: (el) => say(el.dataset.say, el),
    'listen-your-part': (el) => {
      const g = activeGuide();
      const text = state.lang !== 'en'
        ? `${g.form_title_translated || g.form_title_en}। ${g.tip_translated || g.tip_en}`
        : `${g.form_title_en}. ${g.tip_en}`;
      say(text, el);
    },
    'listen-guide-step': (el) => {
      const g = activeGuide();
      const step = (g.steps || [])[state.guideStep];
      if (!step) return;
      const text = state.lang !== 'en'
        ? `ধাপ ${step.step_number}। ${step.label_translated || step.label_en}। ${step.instruction_translated || step.instruction_en}`
        : `Step ${step.step_number}. ${step.label_en}. ${step.instruction_en}`;
      say(text, el);
    },
    'listen-question': (el) => { const v = view(); say(`${v.questionBn} ${v.meaningBn}`, el); },
    'listen-spoken': (el) => say(view().spokenText, el),
    'read-details': (el) => say(state.particulars.map((p) => `${p.bn}: ${p.value}`).join('। '), el),
    'read-answers': (el) => say(MOCK.health.map((q, i) => `${q.bn}: ${summaryAnswers()[i].value === 'yes' ? 'হ্যাঁ' : 'না'}`).join('। '), el),
    'hear-lang': (el, e) => { e.stopPropagation(); const l = state.languages.find((x) => x.code === el.dataset.lang); if (l) say(l.name, el, l.code); },

    // Form capture & upload
    'open-camera': () => startFormCamera(),
    'capture-form-photo': () => captureCameraFrame(),
    'upload-form': () => $('#form-file').click(),
    'retake-form': () => startFormCamera(),
    'load-demo': (el) => loadDemoForm(el.dataset.form || 'medical'),

    // Step-by-step advisory guide controls
    'start-guide': () => { state.guideStep = 0; state.showAllSteps = false; go('03b-guide'); },
    'guide-prev': () => {
      const i = stepIndexFrom(state.guideStep, -1);
      if (i === -1) return;
      stopListening();
      state.guideStep = i;
      render($('.screen[data-screen="03b-guide"]'));
      const body = $('.screen[data-screen="03b-guide"] .body'); if (body) body.scrollTop = 0;
    },
    'guide-next': () => {
      stopListening();
      const i = stepIndexFrom(state.guideStep, 1);
      if (i === -1) return go('03c-review');
      state.guideStep = i;
      render($('.screen[data-screen="03b-guide"]'));
      const body = $('.screen[data-screen="03b-guide"] .body'); if (body) body.scrollTop = 0;
    },
    'start-voice': () => startVoice(),
    'pick-answer': (el) => {
      const step = guideSteps()[state.guideStep];
      if (!step) return;
      const v = el.dataset.value;
      state.formAnswers[ansKey(step)] = step.field_type === 'checkbox'
        ? { value: v, bn: v, en: v === 'yes' ? 'Yes' : 'No' }
        : { value: v, bn: v, en: v };
      render($('.screen[data-screen="03b-guide"]'));
    },
    'answer-mic': (el) => toggleMic(el),
    'jump-to-step': (el) => {
      state.guideStep = +el.dataset.index;
      state.showAllSteps = false;
      go('03b-guide');
    },
    'back-to-guide': () => back(),
    'read-form-answers': (el) => {
      const isBn = state.lang !== 'en'; // native language (Bengali or Chinese)
      const text = reviewSteps().map(({ step }) => {
        const a = answerFor(step) || {};
        const label = isBn ? (step.label_translated || step.label_en) : step.label_en;
        const ans = step.field_type === 'checkbox' ? (a.value === 'yes' ? (isBn ? 'হ্যাঁ' : 'Yes') : a.value === 'no' ? (isBn ? 'না' : 'No') : '')
          : (isBn ? (a.bn || a.en) : (a.en || a.bn)) || '';
        return ans ? `${label}: ${ans}` : '';
      }).filter(Boolean).join('। ');
      say(text, el);
    },
    'make-pdf': () => makePdf(),
    'new-form': () => {
      stopCamera(); clearPreview();
      if (state.pdf.url && state.pdf.url.startsWith('blob:')) URL.revokeObjectURL(state.pdf.url);
      const { lang, languages, nativeLang } = state;
      state = fresh(); Object.assign(state, { lang, languages, nativeLang });
      state.history = [];
      go('02a-choose');
    },
    'toggle-all-steps': () => {
      state.showAllSteps = !state.showAllSteps;
      renderGuideScreen();
    },
    'jump-guide-step': (el) => {
      state.guideStep = +el.dataset.index;
      render($('.screen[data-screen="03b-guide"]'));
      const body = $('.screen[data-screen="03b-guide"] .body');
      if (body) body.scrollTop = 0;
    },
    'toggle-guide-lang': () => toggleGuideLanguage(),

    // Preserved Jet actions (screens 04–17)
    'take-card-photo': async () => {
      toast('Reading your card…');
      const scan = await API.scanCard(null);
      go(scan.doubtful && scan.doubtful.includes('dob') ? '05-check-year' : '06-details');
    },
    'fix-year': () => {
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
      stopCamera();
      clearPreview();
      if (state.pdf.url && state.pdf.url.startsWith('blob:')) URL.revokeObjectURL(state.pdf.url);
      const frame = $('#pdf-view'); if (frame) frame.removeAttribute('src');
      const languages = state.languages;
      state = fresh();
      state.languages = languages;
      if ('speechSynthesis' in window) speechSynthesis.cancel();
      applyUiLanguage();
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
    if (el.dataset.lang) return selectLanguage(el.dataset.lang);
  });

  document.addEventListener('keydown', (e) => {
    const lang = e.target.closest && e.target.closest('.lang[data-lang]');
    if (lang && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      selectLanguage(lang.dataset.lang);
      const focusEl = $(`.lang[data-lang="${lang.dataset.lang}"]`);
      if (focusEl) focusEl.focus();
    }
  });

  // Typing an answer inside a guide step
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.matches && el.matches('#guide-answer [data-answer-input]')) {
      const step = guideSteps()[state.guideStep];
      if (step) saveTyped(step, el.value);
    }
    if (el.matches && el.matches('[data-review-en]')) {
      const a = state.formAnswers[el.dataset.reviewEn];
      if (a) a.en = el.value;
    }
  });

  $('#form-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    await processUploadedForm(file);
  });

  $('#camera-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    await processUploadedForm(file);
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
    const main = ['01-language', '02-promises', '02a-choose', '02b-scan-form', '03-your-part', '03b-guide', '03c-review', '03d-filled'];
    const item = (s) => `<li><button data-jump="${s.dataset.screen}">${s.dataset.title}</button></li>`;
    const screens = $$('.screen');
    $('#screen-list').innerHTML =
      '<li class="group-title">Main demo · form → answers → filled PDF</li>' +
      screens.filter((s) => main.includes(s.dataset.screen)).map(item).join('') +
      '<li class="group-title">Backup demo · older mock voice flow</li>' +
      screens.filter((s) => !main.includes(s.dataset.screen)).map(item).join('');
  }

  renderIcons();
  renderKeyboard();
  buildScreenList();

  // Pull live modular language config from backend if running
  API.checkBackend().then(async (ok) => {
    console.info(ok
      ? '[Bondhu] Python backend connected at /api/health.'
      : '[Bondhu] No backend detected (opened offline). Using mock fallback data.');
    if (ok) {
      try {
        const cfg = await API.getConfig();
        if (cfg && Array.isArray(cfg.languages) && cfg.languages.length) {
          state.languages = cfg.languages;
          if ($('.screen[data-screen="01-language"]').classList.contains('is-active')) {
            renderLanguages();
          }
        }
      } catch (err) {
        console.warn('[Bondhu] Could not load /api/config:', err);
      }
    }
  });

  const start = (location.hash || '').slice(1);
  go($(`.screen[data-screen="${start}"]`) ? start : '01-language');
})();
