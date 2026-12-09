/* Generated: full offline MOM medical guide (Bengali written by hand; Chinese comes from i18n-zh.js)
   + sample answers for made-up workers (Bengali and Chinese), so the demo works with no internet and no keys. */
window.BONDHU_MOCK.offlineGuides.medical = {
 "success": true,
 "supported": true,
 "wip": false,
 "source": "offline_mock",
 "form_key": "medical",
 "issuer": "MOM",
 "display_name_en": "Medical Examination Form",
 "display_name_bn": "মেডিকেল পরীক্ষার ফর্ম",
 "form_title_en": "Full Medical Examination Form For Foreign Workers",
 "form_title_translated": "বিদেশী কর্মীদের জন্য সম্পূর্ণ মেডিকেল পরীক্ষার ফর্ম",
 "language": "bn",
 "language_name": "বাংলা",
 "language_en": "Bengali",
 "translation_status": "offline_mock",
 "translation_note": null,
 "advisory_notice_en": "Bondhu helps you prepare your answers in English. You check them, sign by hand and hand in the form yourself. Bondhu never submits anything.",
 "advisory_notice_translated": "বন্ধু আপনার উত্তর ইংরেজিতে তৈরি করে দেয়। আপনি মিলিয়ে দেখবেন, নিজে হাতে সই করবেন, নিজেই ফর্ম জমা দেবেন। বন্ধু কখনো কিছু জমা দেয় না।",
 "tip_en": "Keep your work permit or passport ready while filling out the form.",
 "tip_translated": "ফর্ম পূরণ করার সময় আপনার ওয়ার্ক পারমিট বা পাসপোর্ট হাতে রাখুন।",
 "skip_label_en": "Doctor fills this section — leave blank.",
 "skip_label_translated": "ডাক্তার এই অংশ পূরণ করবেন — ফাঁকা রাখুন।",
 "worker_step_count": 28,
 "skip_field_count": 42,
 "sections": [
  {
   "name_en": "Part I Personal Particulars of Foreign Worker",
   "is_skip": false,
   "field_count": 8,
   "filled_by": "unclear",
   "name_translated": "অংশ ১: বিদেশী কর্মীর ব্যক্তিগত তথ্য"
  },
  {
   "name_en": "Part II Medical History",
   "is_skip": false,
   "field_count": 20,
   "filled_by": "worker",
   "name_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস"
  },
  {
   "name_en": "Part III Clinical Examinations and Tests",
   "is_skip": true,
   "field_count": 33,
   "filled_by": "doctor",
   "name_translated": "অংশ ৩: ডাক্তারি পরীক্ষা"
  },
  {
   "name_en": "Part IV Vaccination given",
   "is_skip": true,
   "field_count": 3,
   "filled_by": "doctor",
   "name_translated": "অংশ ৪: টিকা"
  },
  {
   "name_en": "Part V Certification from the Doctor",
   "is_skip": true,
   "field_count": 6,
   "filled_by": "doctor",
   "name_translated": "অংশ ৫: ডাক্তারের সনদ"
  }
 ],
 "steps": [
  {
   "step_number": 1,
   "field_order": 1,
   "section_en": "Part I Personal Particulars of Foreign Worker",
   "label_en": "Name",
   "field_type": "text",
   "filled_by": "unclear",
   "source_text": "Name: ____________________________________________",
   "depends_on_en": null,
   "instruction_en": "Give the full name for 'Name' exactly as printed on the passport (no Mr/Ms).",
   "options": [],
   "section_translated": "অংশ ১: বিদেশী কর্মীর ব্যক্তিগত তথ্য",
   "label_translated": "নাম",
   "instruction_translated": "পাসপোর্টে যেভাবে লেখা আছে ঠিক সেভাবে পুরো নাম বলুন (Mr/Ms ছাড়া)।",
   "depends_on_translated": null
  },
  {
   "step_number": 2,
   "field_order": 2,
   "section_en": "Part I Personal Particulars of Foreign Worker",
   "label_en": "Travel Document No.",
   "field_type": "text",
   "filled_by": "unclear",
   "source_text": "Travel Document No._________________",
   "depends_on_en": null,
   "instruction_en": "Give your passport / travel document number exactly as printed on your passport.",
   "options": [],
   "section_translated": "অংশ ১: বিদেশী কর্মীর ব্যক্তিগত তথ্য",
   "label_translated": "পাসপোর্ট নম্বর",
   "instruction_translated": "পাসপোর্টে যেভাবে লেখা আছে ঠিক সেভাবে পাসপোর্ট নম্বর বলুন।",
   "depends_on_translated": null
  },
  {
   "step_number": 3,
   "field_order": 3,
   "section_en": "Part I Personal Particulars of Foreign Worker",
   "label_en": "Sex",
   "field_type": "choice",
   "filled_by": "unclear",
   "source_text": "Sex: *Male / Female",
   "depends_on_en": null,
   "instruction_en": "Choose Male or Female.",
   "options": [
    "Male",
    "Female"
   ],
   "section_translated": "অংশ ১: বিদেশী কর্মীর ব্যক্তিগত তথ্য",
   "label_translated": "লিঙ্গ",
   "instruction_translated": "পুরুষ বা মহিলা বেছে নিন।",
   "depends_on_translated": null
  },
  {
   "step_number": 4,
   "field_order": 4,
   "section_en": "Part I Personal Particulars of Foreign Worker",
   "label_en": "Height",
   "field_type": "number",
   "filled_by": "unclear",
   "source_text": "Height: ________ cm",
   "depends_on_en": null,
   "instruction_en": "Give your height in centimetres (cm).",
   "options": [],
   "section_translated": "অংশ ১: বিদেশী কর্মীর ব্যক্তিগত তথ্য",
   "label_translated": "উচ্চতা",
   "instruction_translated": "আপনার উচ্চতা সেন্টিমিটারে (cm) বলুন।",
   "depends_on_translated": null
  },
  {
   "step_number": 5,
   "field_order": 5,
   "section_en": "Part I Personal Particulars of Foreign Worker",
   "label_en": "Occupation",
   "field_type": "text",
   "filled_by": "unclear",
   "source_text": "Occupation: ___________________________________",
   "depends_on_en": null,
   "instruction_en": "Give your answer for 'Occupation'.",
   "options": [],
   "section_translated": "অংশ ১: বিদেশী কর্মীর ব্যক্তিগত তথ্য",
   "label_translated": "পেশা",
   "instruction_translated": "আপনি কী কাজ করেন, বলুন।",
   "depends_on_translated": null
  },
  {
   "step_number": 6,
   "field_order": 6,
   "section_en": "Part I Personal Particulars of Foreign Worker",
   "label_en": "Date of Birth",
   "field_type": "date",
   "filled_by": "unclear",
   "source_text": "Date of Birth: _______________",
   "depends_on_en": null,
   "instruction_en": "Give your date of birth (day, month, year), exactly as on your passport.",
   "options": [],
   "section_translated": "অংশ ১: বিদেশী কর্মীর ব্যক্তিগত তথ্য",
   "label_translated": "জন্ম তারিখ",
   "instruction_translated": "পাসপোর্টে যেমন আছে, আপনার জন্ম তারিখ (দিন, মাস, বছর) দিন।",
   "depends_on_translated": null
  },
  {
   "step_number": 7,
   "field_order": 7,
   "section_en": "Part I Personal Particulars of Foreign Worker",
   "label_en": "Nationality/Citizenship",
   "field_type": "text",
   "filled_by": "unclear",
   "source_text": "Nationality/Citizenship: _______________",
   "depends_on_en": null,
   "instruction_en": "Give your answer for 'Nationality/Citizenship'.",
   "options": [],
   "section_translated": "অংশ ১: বিদেশী কর্মীর ব্যক্তিগত তথ্য",
   "label_translated": "জাতীয়তা",
   "instruction_translated": "আপনি কোন দেশের নাগরিক, বলুন।",
   "depends_on_translated": null
  },
  {
   "step_number": 8,
   "field_order": 8,
   "section_en": "Part I Personal Particulars of Foreign Worker",
   "label_en": "Weight",
   "field_type": "number",
   "filled_by": "unclear",
   "source_text": "Weight: ________ kg",
   "depends_on_en": null,
   "instruction_en": "Give your weight in kilograms (kg).",
   "options": [],
   "section_translated": "অংশ ১: বিদেশী কর্মীর ব্যক্তিগত তথ্য",
   "label_translated": "ওজন",
   "instruction_translated": "আপনার ওজন কিলোগ্রামে (kg) বলুন।",
   "depends_on_translated": null
  },
  {
   "step_number": 9,
   "field_order": 9,
   "section_en": "Part II Medical History",
   "label_en": "Mental Illness",
   "field_type": "checkbox",
   "filled_by": "worker",
   "source_text": "1 Mental illness  ",
   "depends_on_en": null,
   "instruction_en": "Have you ever had: Mental Illness? Answer Yes or No.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "মানসিক অসুস্থতা",
   "instruction_translated": "আপনার কি কখনো মানসিক অসুস্থতা হয়েছে? হ্যাঁ বা না বলুন।",
   "depends_on_translated": null
  },
  {
   "step_number": 10,
   "field_order": 10,
   "section_en": "Part II Medical History",
   "label_en": "Mental Illness - If yes, give brief details",
   "field_type": "text",
   "filled_by": "worker",
   "source_text": "If yes, give brief details",
   "depends_on_en": "Mental Illness Yes",
   "instruction_en": "Say briefly what happened and when. Condition: Mental Illness Yes.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "মানসিক অসুস্থতা: হ্যাঁ হলে, বিস্তারিত",
   "instruction_translated": "কী হয়েছিল, কবে? সংক্ষেপে নিজের ভাষায় বলুন।",
   "depends_on_translated": "মানসিক অসুস্থতা: হ্যাঁ বললে"
  },
  {
   "step_number": 11,
   "field_order": 11,
   "section_en": "Part II Medical History",
   "label_en": "Epilepsy",
   "field_type": "checkbox",
   "filled_by": "worker",
   "source_text": "2 Epilepsy  ",
   "depends_on_en": null,
   "instruction_en": "Have you ever had: Epilepsy? Answer Yes or No.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "মৃগী রোগ",
   "instruction_translated": "আপনার কি কখনো মৃগী রোগ হয়েছে? হ্যাঁ বা না বলুন।",
   "depends_on_translated": null
  },
  {
   "step_number": 12,
   "field_order": 12,
   "section_en": "Part II Medical History",
   "label_en": "Epilepsy - If yes, give brief details",
   "field_type": "text",
   "filled_by": "worker",
   "source_text": "If yes, give brief details",
   "depends_on_en": "Epilepsy Yes",
   "instruction_en": "Say briefly what happened and when. Condition: Epilepsy Yes.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "মৃগী রোগ: হ্যাঁ হলে, বিস্তারিত",
   "instruction_translated": "কী হয়েছিল, কবে? সংক্ষেপে নিজের ভাষায় বলুন।",
   "depends_on_translated": "মৃগী রোগ: হ্যাঁ বললে"
  },
  {
   "step_number": 13,
   "field_order": 13,
   "section_en": "Part II Medical History",
   "label_en": "Chronic Asthma",
   "field_type": "checkbox",
   "filled_by": "worker",
   "source_text": "3 Chronic Asthma  ",
   "depends_on_en": null,
   "instruction_en": "Have you ever had: Chronic Asthma? Answer Yes or No.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "দীর্ঘস্থায়ী হাঁপানি",
   "instruction_translated": "আপনার কি কখনো দীর্ঘস্থায়ী হাঁপানি হয়েছে? হ্যাঁ বা না বলুন।",
   "depends_on_translated": null
  },
  {
   "step_number": 14,
   "field_order": 14,
   "section_en": "Part II Medical History",
   "label_en": "Chronic Asthma - If yes, give brief details",
   "field_type": "text",
   "filled_by": "worker",
   "source_text": "If yes, give brief details",
   "depends_on_en": "Chronic Asthma Yes",
   "instruction_en": "Say briefly what happened and when. Condition: Chronic Asthma Yes.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "দীর্ঘস্থায়ী হাঁপানি: হ্যাঁ হলে, বিস্তারিত",
   "instruction_translated": "কী হয়েছিল, কবে? সংক্ষেপে নিজের ভাষায় বলুন।",
   "depends_on_translated": "দীর্ঘস্থায়ী হাঁপানি: হ্যাঁ বললে"
  },
  {
   "step_number": 15,
   "field_order": 15,
   "section_en": "Part II Medical History",
   "label_en": "Diabetes Mellitus",
   "field_type": "checkbox",
   "filled_by": "worker",
   "source_text": "4 Diabetes Mellitus  ",
   "depends_on_en": null,
   "instruction_en": "Have you ever had: Diabetes Mellitus? Answer Yes or No.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "ডায়াবেটিস",
   "instruction_translated": "আপনার কি কখনো ডায়াবেটিস হয়েছে? হ্যাঁ বা না বলুন।",
   "depends_on_translated": null
  },
  {
   "step_number": 16,
   "field_order": 16,
   "section_en": "Part II Medical History",
   "label_en": "Diabetes Mellitus - If yes, give brief details",
   "field_type": "text",
   "filled_by": "worker",
   "source_text": "If yes, give brief details",
   "depends_on_en": "Diabetes Mellitus Yes",
   "instruction_en": "Say briefly what happened and when. Condition: Diabetes Mellitus Yes.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "ডায়াবেটিস: হ্যাঁ হলে, বিস্তারিত",
   "instruction_translated": "কী হয়েছিল, কবে? সংক্ষেপে নিজের ভাষায় বলুন।",
   "depends_on_translated": "ডায়াবেটিস: হ্যাঁ বললে"
  },
  {
   "step_number": 17,
   "field_order": 17,
   "section_en": "Part II Medical History",
   "label_en": "Hypertension",
   "field_type": "checkbox",
   "filled_by": "worker",
   "source_text": "5 Hypertension  ",
   "depends_on_en": null,
   "instruction_en": "Have you ever had: Hypertension? Answer Yes or No.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "উচ্চ রক্তচাপ",
   "instruction_translated": "আপনার কি কখনো উচ্চ রক্তচাপ হয়েছে? হ্যাঁ বা না বলুন।",
   "depends_on_translated": null
  },
  {
   "step_number": 18,
   "field_order": 18,
   "section_en": "Part II Medical History",
   "label_en": "Hypertension - If yes, give brief details",
   "field_type": "text",
   "filled_by": "worker",
   "source_text": "If yes, give brief details",
   "depends_on_en": "Hypertension Yes",
   "instruction_en": "Say briefly what happened and when. Condition: Hypertension Yes.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "উচ্চ রক্তচাপ: হ্যাঁ হলে, বিস্তারিত",
   "instruction_translated": "কী হয়েছিল, কবে? সংক্ষেপে নিজের ভাষায় বলুন।",
   "depends_on_translated": "উচ্চ রক্তচাপ: হ্যাঁ বললে"
  },
  {
   "step_number": 19,
   "field_order": 19,
   "section_en": "Part II Medical History",
   "label_en": "Tuberculosis",
   "field_type": "checkbox",
   "filled_by": "worker",
   "source_text": "6 Tuberculosis  ",
   "depends_on_en": null,
   "instruction_en": "Have you ever had: Tuberculosis? Answer Yes or No.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "যক্ষ্মা",
   "instruction_translated": "আপনার কি কখনো যক্ষ্মা হয়েছে? হ্যাঁ বা না বলুন।",
   "depends_on_translated": null
  },
  {
   "step_number": 20,
   "field_order": 20,
   "section_en": "Part II Medical History",
   "label_en": "Tuberculosis - If yes, give brief details",
   "field_type": "text",
   "filled_by": "worker",
   "source_text": "If yes, give brief details",
   "depends_on_en": "Tuberculosis Yes",
   "instruction_en": "Say briefly what happened and when. Condition: Tuberculosis Yes.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "যক্ষ্মা: হ্যাঁ হলে, বিস্তারিত",
   "instruction_translated": "কী হয়েছিল, কবে? সংক্ষেপে নিজের ভাষায় বলুন।",
   "depends_on_translated": "যক্ষ্মা: হ্যাঁ বললে"
  },
  {
   "step_number": 21,
   "field_order": 21,
   "section_en": "Part II Medical History",
   "label_en": "Heart Disease",
   "field_type": "checkbox",
   "filled_by": "worker",
   "source_text": "7 Heart Disease  ",
   "depends_on_en": null,
   "instruction_en": "Have you ever had: Heart Disease? Answer Yes or No.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "হৃদরোগ",
   "instruction_translated": "আপনার কি কখনো হৃদরোগ হয়েছে? হ্যাঁ বা না বলুন।",
   "depends_on_translated": null
  },
  {
   "step_number": 22,
   "field_order": 22,
   "section_en": "Part II Medical History",
   "label_en": "Heart Disease - If yes, give brief details",
   "field_type": "text",
   "filled_by": "worker",
   "source_text": "If yes, give brief details",
   "depends_on_en": "Heart Disease Yes",
   "instruction_en": "Say briefly what happened and when. Condition: Heart Disease Yes.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "হৃদরোগ: হ্যাঁ হলে, বিস্তারিত",
   "instruction_translated": "কী হয়েছিল, কবে? সংক্ষেপে নিজের ভাষায় বলুন।",
   "depends_on_translated": "হৃদরোগ: হ্যাঁ বললে"
  },
  {
   "step_number": 23,
   "field_order": 23,
   "section_en": "Part II Medical History",
   "label_en": "Malaria",
   "field_type": "checkbox",
   "filled_by": "worker",
   "source_text": "8 Malaria  ",
   "depends_on_en": null,
   "instruction_en": "Have you ever had: Malaria? Answer Yes or No.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "ম্যালেরিয়া",
   "instruction_translated": "আপনার কি কখনো ম্যালেরিয়া হয়েছে? হ্যাঁ বা না বলুন।",
   "depends_on_translated": null
  },
  {
   "step_number": 24,
   "field_order": 24,
   "section_en": "Part II Medical History",
   "label_en": "Malaria - If yes, give brief details",
   "field_type": "text",
   "filled_by": "worker",
   "source_text": "If yes, give brief details",
   "depends_on_en": "Malaria Yes",
   "instruction_en": "Say briefly what happened and when. Condition: Malaria Yes.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "ম্যালেরিয়া: হ্যাঁ হলে, বিস্তারিত",
   "instruction_translated": "কী হয়েছিল, কবে? সংক্ষেপে নিজের ভাষায় বলুন।",
   "depends_on_translated": "ম্যালেরিয়া: হ্যাঁ বললে"
  },
  {
   "step_number": 25,
   "field_order": 25,
   "section_en": "Part II Medical History",
   "label_en": "Operations",
   "field_type": "checkbox",
   "filled_by": "worker",
   "source_text": "9 Operations  ",
   "depends_on_en": null,
   "instruction_en": "Have you ever had: Operations? Answer Yes or No.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "অপারেশন",
   "instruction_translated": "আপনার কি কখনো অপারেশন হয়েছে? হ্যাঁ বা না বলুন।",
   "depends_on_translated": null
  },
  {
   "step_number": 26,
   "field_order": 26,
   "section_en": "Part II Medical History",
   "label_en": "Operations - If yes, give brief details",
   "field_type": "text",
   "filled_by": "worker",
   "source_text": "If yes, give brief details",
   "depends_on_en": "Operations Yes",
   "instruction_en": "Say briefly what happened and when. Condition: Operations Yes.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "অপারেশন: হ্যাঁ হলে, বিস্তারিত",
   "instruction_translated": "কী হয়েছিল, কবে? সংক্ষেপে নিজের ভাষায় বলুন।",
   "depends_on_translated": "অপারেশন: হ্যাঁ বললে"
  },
  {
   "step_number": 27,
   "field_order": 27,
   "section_en": "Part II Medical History",
   "label_en": "Signature of Foreign Worker",
   "field_type": "signature",
   "filled_by": "worker",
   "source_text": "Signature of Foreign Worker",
   "depends_on_en": null,
   "instruction_en": "Bondhu leaves this blank. Sign here yourself, by hand, after you check the printed form.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "কর্মীর স্বাক্ষর",
   "instruction_translated": "বন্ধু এটা ফাঁকা রাখবে। ছাপানো ফর্ম মিলিয়ে দেখে নিজে হাতে এখানে সই করবেন।",
   "depends_on_translated": null
  },
  {
   "step_number": 28,
   "field_order": 28,
   "section_en": "Part II Medical History",
   "label_en": "Date",
   "field_type": "date",
   "filled_by": "worker",
   "source_text": "Date",
   "depends_on_en": null,
   "instruction_en": "Pick the date to write here. If this is next to your signature, use the day you sign.",
   "options": [],
   "section_translated": "অংশ ২: স্বাস্থ্যের ইতিহাস",
   "label_translated": "তারিখ",
   "instruction_translated": "এখানে তারিখ দিন। সইয়ের পাশে হলে, যেদিন সই করবেন সেই তারিখ।",
   "depends_on_translated": null
  }
 ]
};
window.BONDHU_MOCK.sampleAnswers = { medical: {
 "Name": {
  "value": "text",
  "bn": "RAHMAN MD ARIF",
  "en": "RAHMAN MD ARIF"
 },
 "Travel Document No.": {
  "value": "text",
  "bn": "EB0123456",
  "en": "EB0123456"
 },
 "Sex": {
  "value": "Male",
  "bn": "Male",
  "en": "Male"
 },
 "Height": {
  "value": "text",
  "bn": "১৭০",
  "en": "170"
 },
 "Occupation": {
  "value": "text",
  "bn": "নির্মাণ শ্রমিক",
  "en": "Construction worker"
 },
 "Date of Birth": {
  "value": "1996-03-14",
  "bn": "1996-03-14",
  "en": "14/03/1996"
 },
 "Nationality/Citizenship": {
  "value": "text",
  "bn": "বাংলাদেশি",
  "en": "Bangladeshi"
 },
 "Weight": {
  "value": "text",
  "bn": "৬৪",
  "en": "64"
 },
 "Mental Illness": {
  "value": "no"
 },
 "Epilepsy": {
  "value": "no"
 },
 "Chronic Asthma": {
  "value": "no"
 },
 "Diabetes Mellitus": {
  "value": "no"
 },
 "Hypertension": {
  "value": "no"
 },
 "Tuberculosis": {
  "value": "no"
 },
 "Heart Disease": {
  "value": "no"
 },
 "Malaria": {
  "value": "no"
 },
 "Operations": {
  "value": "yes"
 },
 "Operations - If yes, give brief details": {
  "value": "text",
  "bn": "২০১৯ সালে কাজের সময় বাঁ পা ভেঙেছিল। অপারেশন করে রড দিয়েছে।",
  "en": "Fracture of left leg at work, 2019. Surgery done, metal rod inserted."
 },
 "Date": {
  "value": "2026-12-09",
  "bn": "2026-12-09",
  "en": "09/12/2026"
 }
} };
window.BONDHU_MOCK.sampleAnswersZh = { medical: {
 "Name": {
  "value": "text",
  "bn": "ZHANG JIANGUO",
  "en": "ZHANG JIANGUO"
 },
 "Travel Document No.": {
  "value": "text",
  "bn": "EA1234567",
  "en": "EA1234567"
 },
 "Sex": {
  "value": "Male",
  "bn": "Male",
  "en": "Male"
 },
 "Height": {
  "value": "text",
  "bn": "172",
  "en": "172"
 },
 "Occupation": {
  "value": "text",
  "bn": "建筑工人",
  "en": "Construction worker"
 },
 "Date of Birth": {
  "value": "1990-08-21",
  "bn": "1990-08-21",
  "en": "21/08/1990"
 },
 "Nationality/Citizenship": {
  "value": "text",
  "bn": "中国",
  "en": "Chinese"
 },
 "Weight": {
  "value": "text",
  "bn": "68",
  "en": "68"
 },
 "Mental Illness": {
  "value": "no"
 },
 "Epilepsy": {
  "value": "no"
 },
 "Chronic Asthma": {
  "value": "no"
 },
 "Diabetes Mellitus": {
  "value": "no"
 },
 "Hypertension": {
  "value": "no"
 },
 "Tuberculosis": {
  "value": "no"
 },
 "Heart Disease": {
  "value": "no"
 },
 "Malaria": {
  "value": "no"
 },
 "Operations": {
  "value": "yes"
 },
 "Operations - If yes, give brief details": {
  "value": "text",
  "bn": "2019年在工地摔断左腿，动了手术，打了钢钉。",
  "en": "Fracture of left leg at work, 2019. Surgery done, metal rod inserted."
 },
 "Date": {
  "value": "2026-12-09",
  "bn": "2026-12-09",
  "en": "09/12/2026"
 }
} };
