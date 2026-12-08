/* =========================================================
   MOCK DATA — everything the AI will eventually provide.
   All names and numbers are synthetic (not a real worker).
   Teammates: replace these with real API results in api.js.
   ========================================================= */

window.BONDHU_MOCK = {
  languages: [
    { code: 'bn', name: 'বাংলা', en: 'Bengali', cls: '' },
    { code: 'ta', name: 'தமிழ்', en: 'Tamil', cls: 'lang-ta' },
    { code: 'my', name: 'မြန်မာ', en: 'Burmese', cls: 'lang-my' },
    { code: 'en', name: 'English', en: 'English', cls: '' },
  ],

  /* What "recognise the form" returns (02b). Compare: output/medical-blank.json from main.py */
  form: {
    title: 'Full Medical Examination Form for Foreign Workers',
    issuer: 'MOM',
    workerQuestions: 17,
  },

  /* What the work-permit scan returns (04 → 05). DOB is wrong on purpose:
     OCR read 2016, so Bondhu asks instead of guessing. */
  cardScan: {
    name: 'RAHMAN MD ARIF',
    fin: 'G1234567X',
    dob: '14-03-2016',
    sex: 'M',
    nationality: 'BANGLADESHI',
    doubtful: ['dob'],
  },

  /* Part I particulars (06). `bn` = Bengali label, `en` = English label. */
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

  /* Part II: the 9 yes/no health questions (07/08). `meaning` is the
     plain-words explanation the AI writes; only asthma has one in the design. */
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

  /* What speech-to-text + translation return for the "yes" detail (09 → 10 → 13). */
  speech: {
    partial: '২০১৯ সালে কাজের সময় বাঁ পা ভেঙেছিল। অপারেশন…',
    full: '২০১৯ সালে কাজের সময় বাঁ পা ভেঙেছিল। অপারেশন করে রড দিয়েছে।',
    english: 'Fracture of left leg at work, 2019. Surgery done, metal rod inserted.',
    shortEn: 'left leg, 2019',
  },
};
