/* =========================================================
   MOCK DATA — synthetic defaults & offline fallback data.
   When served by backend/server.py (http://localhost:8000),
   real form recognition (Gemini) and translation (Azure)
   replace the form guide automatically via js/api.js.
   ========================================================= */

window.BONDHU_MOCK = {
  /* Modular language list (mirrors backend/form_registry.py).
     To enable another language later, set status: 'active' in both places. */
  languages: [
    { code: 'bn', name: 'বাংলা', en: 'Bengali', status: 'active', cls: '' },
    { code: 'en', name: 'English', en: 'English', status: 'active', cls: '' },
    { code: 'ta', name: 'தமிழ்', en: 'Tamil', status: 'wip', cls: 'lang-ta' },
    { code: 'my', name: 'မြန်မာ', en: 'Burmese', status: 'wip', cls: 'lang-my' },
    { code: 'zh-Hans', name: '中文', en: 'Mandarin', status: 'active', cls: '' },
    { code: 'hi', name: 'हिन्दी', en: 'Hindi', status: 'wip', cls: '' },
  ],

  /* What "recognise the form" returns (02b) in offline fallback mode. */
  form: {
    title: 'Full Medical Examination Form for Foreign Workers',
    issuer: 'MOM',
    workerQuestions: 17,
  },

  /* Offline fallback guides (used only when index.html is opened via file:// without the backend). */
  offlineGuides: {
    medical: {
      success: true,
      supported: true,
      wip: false,
      source: 'offline_mock',
      form_key: 'medical',
      issuer: 'MOM',
      display_name_en: 'Medical Examination Form',
      display_name_bn: 'মেডিকেল পরীক্ষার ফর্ম',
      form_title_en: 'Full Medical Examination Form For Foreign Workers',
      form_title_translated: 'বিদেশী কর্মীদের জন্য সম্পূর্ণ মেডিকেল পরীক্ষার ফর্ম',
      language: 'bn',
      language_name: 'বাংলা',
      language_en: 'Bengali',
      translation_status: 'offline_mock',
      advisory_notice_en: 'Bondhu helps you prepare your answers in English. You check them, sign by hand and hand in the form yourself. Bondhu never submits anything.',
      advisory_notice_translated: 'বন্ধু আপনার উত্তর ইংরেজিতে তৈরি করে দেয়। আপনি মিলিয়ে দেখবেন, নিজে হাতে সই করবেন, নিজেই ফর্ম জমা দেবেন। বন্ধু কখনো কিছু জমা দেয় না।',
      tip_en: 'Keep your work permit or passport ready while filling out the form.',
      tip_translated: 'ফর্ম পূরণ করার সময় আপনার ওয়ার্ক পারমিট বা পাসপোর্ট হাতে রাখুন।',
      skip_label_en: 'Doctor fills this section — leave blank.',
      skip_label_translated: 'ডাক্তার এই অংশ পূরণ করবেন — ফাঁকা রাখুন।',
      worker_step_count: 3,
      skip_field_count: 3,
      sections: [
        { name_en: 'Part I Personal Particulars of Foreign Worker', name_translated: 'অংশ ১: বিদেশী কর্মীর ব্যক্তিগত তথ্য', is_skip: false, field_count: 8 },
        { name_en: 'Part II Medical History', name_translated: 'অংশ ২: স্বাস্থ্যের ইতিহাস', is_skip: false, field_count: 20 },
        { name_en: 'Part III–V Doctor Examination & Certification', name_translated: 'অংশ ৩–৫: ডাক্তারের পরীক্ষা ও সনদ', is_skip: true, field_count: 35 },
      ],
      steps: [
        {
          step_number: 1, section_en: 'Part I Personal Particulars', section_translated: 'অংশ ১: ব্যক্তিগত তথ্য',
          label_en: 'Name', label_translated: 'নাম', field_type: 'text',
          source_text: 'Name: _______________', depends_on_en: null, depends_on_translated: null,
          instruction_en: 'Write your full name exactly as printed on your passport.',
          instruction_translated: 'আপনার পাসপোর্টে যেমন লেখা আছে ঠিক তেমন করে পুরো নাম লিখুন।',
        },
        {
          step_number: 2, section_en: 'Part I Personal Particulars', section_translated: 'অংশ ১: ব্যক্তিগত তথ্য',
          label_en: 'Travel Document No.', label_translated: 'পাসপোর্ট / ট্রাভেল ডকুমেন্ট নম্বর', field_type: 'text',
          source_text: 'Travel Document No.: _______________', depends_on_en: null, depends_on_translated: null,
          instruction_en: 'Copy your passport number exactly from your passport.',
          instruction_translated: 'আপনার পাসপোর্ট থেকে পাসপোর্ট নম্বরটি সঠিকভাবে লিখুন।',
        },
        {
          step_number: 3, section_en: 'Part II Medical History', section_translated: 'অংশ ২: স্বাস্থ্যের ইতিহাস',
          label_en: 'Signature of Migrant Worker', label_translated: 'কর্মীর স্বাক্ষর', field_type: 'signature',
          source_text: 'Signature of Migrant Worker', depends_on_en: null, depends_on_translated: null,
          instruction_en: 'Sign your name on the form after checking your medical history answers.',
          instruction_translated: 'স্বাস্থ্যের ইতিহাসের উত্তরগুলো যাচাই করে ফর্মে আপনার স্বাক্ষর দিন।',
        },
      ],
    },
    visit_pass: {
      success: true,
      supported: true,
      wip: false,
      source: 'offline_mock',
      form_key: 'visit_pass',
      issuer: 'MOM',
      display_name_en: "Dependant's / Long-Term Visit Pass Form",
      display_name_bn: 'ভিজিট পাস / ডিপেন্ডেন্ট পাস ফর্ম',
      form_title_en: "Dependant's Pass / Long-Term Visit Pass Application Form (DP/LTVP)",
      form_title_translated: 'ডিপেন্ডেন্ট পাস / লং-টার্ম ভিজিট পাস আবেদন ফর্ম (DP/LTVP)',
      language: 'bn',
      language_name: 'বাংলা',
      language_en: 'Bengali',
      translation_status: 'offline_mock',
      advisory_notice_en: 'Bondhu helps you prepare your answers in English. You check them, sign by hand and hand in the form yourself. Bondhu never submits anything.',
      advisory_notice_translated: 'বন্ধু আপনার উত্তর ইংরেজিতে তৈরি করে দেয়। আপনি মিলিয়ে দেখবেন, নিজে হাতে সই করবেন, নিজেই ফর্ম জমা দেবেন। বন্ধু কখনো কিছু জমা দেয় না।',
      tip_en: "Keep both your passport and the work pass holder's FIN details ready.",
      tip_translated: 'আপনার পাসপোর্ট এবং ওয়ার্ক পাস ধারীর FIN তথ্য হাতে রাখুন।',
      skip_label_en: 'Local sponsor / employment agency fills this section — leave blank.',
      skip_label_translated: 'স্থানীয় স্পনসর / এজেন্সি এই অংশ পূরণ করবে — ফাঁকা রাখুন।',
      worker_step_count: 2,
      skip_field_count: 2,
      sections: [
        { name_en: 'Part 1 - Application Information', name_translated: 'অংশ ১: আবেদনের তথ্য', is_skip: false, field_count: 8 },
        { name_en: "Part 2 - Foreigner's Personal Information", name_translated: 'অংশ ২: আবেদনকারীর ব্যক্তিগত তথ্য', is_skip: false, field_count: 18 },
        { name_en: 'Part 7–8 Local Sponsor & Agency', name_translated: 'অংশ ৭–৮: স্থানীয় স্পনসর ও এজেন্সি', is_skip: true, field_count: 2 },
      ],
      steps: [
        {
          step_number: 1, section_en: 'Part 1 - Application Information', section_translated: 'অংশ ১: আবেদনের তথ্য',
          label_en: 'Email Address', label_translated: 'ইমেইল ঠিকানা', field_type: 'text',
          source_text: 'Email Address', depends_on_en: null, depends_on_translated: null,
          instruction_en: 'Write an active email address so MOM can contact you about this application.',
          instruction_translated: 'একটি সচল ইমেইল ঠিকানা লিখুন যাতে MOM আপনার সাথে যোগাযোগ করতে পারে।',
        },
        {
          step_number: 2, section_en: 'Part 2A - Personal Particulars', section_translated: 'অংশ ২ক: ব্যক্তিগত তথ্য',
          label_en: 'Full Name (as on travel document)', label_translated: 'পুরো নাম (পাসপোর্ট অনুযায়ী)', field_type: 'text',
          source_text: 'Name (as on travel document)', depends_on_en: null, depends_on_translated: null,
          instruction_en: 'Write the full name exactly as printed on the passport (excluding Mr/Ms).',
          instruction_translated: 'পাসপোর্টে যেমন লেখা আছে ঠিক তেমন করে পুরো নাম লিখুন।',
        },
      ],
    },
  },

  /* What the work-permit scan returns (04 → 05) — preserved for future screens. */
  cardScan: {
    name: 'RAHMAN MD ARIF',
    fin: 'G1234567X',
    dob: '14-03-2016',
    sex: 'M',
    nationality: 'BANGLADESHI',
    doubtful: ['dob'],
  },

  particulars: [
    { key: 'name', bn: 'নাম', en: 'Name', value: 'RAHMAN MD ARIF' },
    { key: 'dob', bn: 'জন্ম তারিখ', en: 'Date of birth', value: '14-03-1996', fixed: true },
    { key: 'passport', bn: 'পাসপোর্ট নম্বর', en: 'Passport no.', value: 'EB0123456' },
    { key: 'sex', bn: 'লিঙ্গ', en: 'Sex', value: 'Male' },
    { key: 'nationality', bn: 'জাতীয়তা', en: 'Nationality', value: 'Bangladeshi' },
    { key: 'occupation', bn: 'পেশা', en: 'Occupation', value: 'Construction worker' },
    { key: 'height', bn: 'উচ্চতা', en: 'Height', value: '170 cm' },
    { key: 'weight', bn: 'ওজন', en: 'Weight', value: '64 kg' },
  ],

  health: [
    { key: 'mental', bn: 'মানসিক অসুস্থতা', en: 'Mental illness', qEn: 'Have you ever had a mental illness?' },
    { key: 'epilepsy', bn: 'মৃগী রোগ', en: 'Epilepsy', qEn: 'Have you ever had epilepsy?' },
    { key: 'asthma', bn: 'হাঁপানি', en: 'Asthma', qEn: 'Have you ever had asthma?',
      meaning: { bn: 'মানে: শ্বাস নিতে কষ্ট, বুকে শাঁ শাঁ শব্দ', en: 'Means: hard to breathe, wheezing chest' } },
    { key: 'diabetes', bn: 'ডায়াবেটিস', en: 'Diabetes', qEn: 'Have you ever had diabetes?' },
    { key: 'bp', bn: 'উচ্চ রক্তচাপ', en: 'High blood pressure', qEn: 'Have you ever had high blood pressure?' },
    { key: 'tb', bn: 'যক্ষ্মা', en: 'Tuberculosis', qEn: 'Have you ever had tuberculosis?' },
    { key: 'heart', bn: 'হৃদরোগ', en: 'Heart disease', qEn: 'Have you ever had heart disease?' },
    { key: 'malaria', bn: 'ম্যালেরিয়া', en: 'Malaria', qEn: 'Have you ever had malaria?' },
    { key: 'operation', bn: 'অপারেশন', en: 'Operations', qEn: 'Have you ever had an operation?',
      qBn: 'আপনার কি কখনো অপারেশন হয়েছে?',
      followBn: 'কী অপারেশন, কবে? নিজের ভাষায় বলুন।',
      followEn: 'What operation, and when? Say it in your own words.' },
  ],

  speech: {
    partial: '২০১৯ সালে কাজের সময় বাঁ পা ভেঙেছিল। অপারেশন…',
    full: '২০১৯ সালে কাজের সময় বাঁ পা ভেঙেছিল। অপারেশন করে রড দিয়েছে।',
    english: 'Fracture of left leg at work, 2019. Surgery done, metal rod inserted.',
    shortEn: 'left leg, 2019',
  },
};
