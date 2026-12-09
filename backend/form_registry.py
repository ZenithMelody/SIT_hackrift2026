"""
Modular registry for Bondhu's supported languages, supported form types,
and step-by-step advisory guide builder.

Design goal:
- Keep Ryan's main.py (Gemini FormStructure extraction) and XY's orc_main.py
  (AzureTranslator) intact and reusable.
- Centralize form types and languages here so adding a new form or enabling
  a WIP language later only requires updating these config tables.
"""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any, Optional

from main import FormField, FormStructure
from orc_main import AzureTranslator

logger = logging.getLogger(__name__)

ROOT_DIR = Path(__file__).resolve().parent.parent

# =========================================================================
# 1. LANGUAGE REGISTRY
#    To enable another language later, change status from "wip" to "active".
# =========================================================================
LANGUAGE_CONFIG: list[dict[str, Any]] = [
    {
        "code": "bn",
        "name": "বাংলা",
        "en": "Bengali",
        "azure_code": "bn",
        "status": "active",
        "font_class": "",
    },
    {
        "code": "en",
        "name": "English",
        "en": "English",
        "azure_code": "en",
        "status": "active",
        "font_class": "",
    },
    {
        "code": "ta",
        "name": "தமிழ்",
        "en": "Tamil",
        "azure_code": "ta",
        "status": "wip",
        "font_class": "lang-ta",
    },
    {
        "code": "my",
        "name": "မြန်မာ",
        "en": "Burmese",
        "azure_code": "my",
        "status": "wip",
        "font_class": "lang-my",
    },
    {
        "code": "zh-Hans",
        "name": "中文",
        "en": "Mandarin",
        "azure_code": "zh-Hans",
        "status": "active",
        "font_class": "",
    },
    {
        "code": "hi",
        "name": "हिन्दी",
        "en": "Hindi",
        "azure_code": "hi",
        "status": "wip",
        "font_class": "",
    },
]

LANGUAGE_BY_CODE: dict[str, dict[str, Any]] = {
    item["code"]: item for item in LANGUAGE_CONFIG
}

# =========================================================================
# 2. SUPPORTED FORMS REGISTRY
#    To support another form later, append a new entry to SUPPORTED_FORMS.
# =========================================================================
SUPPORTED_FORMS: dict[str, dict[str, Any]] = {
    "medical": {
        "key": "medical",
        "display_name_en": "Medical Examination Form",
        "display_name_bn": "মেডিকেল পরীক্ষার ফর্ম",
        "issuer": "MOM",
        "keywords": [
            "medical examination",
            "form a11",
            "medical history",
            "clinical examinations",
            "chest x-ray",
            "fit / unfit",
            "foreign workers",
            "migrant worker's work permit",
        ],
        "filename_hints": ["medical", "a11"],
        "sample_json_candidates": [
            "output/blank_medical.json",
            "output/medical-blank.json",
        ],
        "sample_input": "input/blank_medical.pdf",
        "skip_roles": {"doctor"},
        "skip_label_en": "Doctor fills this section — leave blank.",
        "tip_en": "Keep your work permit or passport ready while filling out the form.",
    },
    "visit_pass": {
        "key": "visit_pass",
        "display_name_en": "Dependant's / Long-Term Visit Pass Form",
        "display_name_bn": "ভিজিট পাস / ডিপেন্ডেন্ট পাস ফর্ম",
        "issuer": "MOM",
        "keywords": [
            "visit pass",
            "dependant's pass",
            "dependant’s pass",
            "dpltvp",
            "ltvp",
            "long-term visit",
            "local sponsor",
            "work pass candidate",
            "immigration act",
        ],
        "filename_hints": ["pass", "visit", "dpltvp", "ltvp"],
        "sample_json_candidates": [
            "output/blank_pass.json",
        ],
        "sample_input": "input/blank_pass.pdf",
        "skip_roles": {"sponsor", "official", "doctor"},
        "skip_label_en": "Local sponsor / employment agency fills this section — leave blank.",
        "tip_en": "Keep both your passport and the work pass holder's FIN details ready. Write 'N.A' where not applicable.",
    },
}

# Roles that are NOT filled by the applicant/worker
NON_WORKER_ROLES = {"doctor", "sponsor", "official"}

# Simple in-memory translation cache: (azure_lang_code, source_text) -> translated_text
_TRANSLATION_CACHE: dict[tuple[str, str], str] = {}


def get_language(code: str) -> Optional[dict[str, Any]]:
    return LANGUAGE_BY_CODE.get(code)


def get_public_config() -> dict[str, Any]:
    return {
        "languages": LANGUAGE_CONFIG,
        "supported_forms": [
            {
                "key": f["key"],
                "display_name_en": f["display_name_en"],
                "display_name_bn": f["display_name_bn"],
                "issuer": f["issuer"],
            }
            for f in SUPPORTED_FORMS.values()
        ],
    }


def classify_form(form: FormStructure, filename: str = "") -> Optional[str]:
    """
    Classify an extracted FormStructure into one of SUPPORTED_FORMS keys,
    or return None if the form is not yet supported (WIP).
    """
    title_text = (form.form_title or "").lower()
    sections_text = " ".join({(f.section or "").lower() for f in form.fields})
    labels_text = " ".join((f.label_en or "").lower() for f in form.fields[:20])
    combined = f"{sections_text} {labels_text}"
    fname = (filename or "").lower()

    best_key: Optional[str] = None
    best_score = 0

    for key, cfg in SUPPORTED_FORMS.items():
        score = 0
        for kw in cfg["keywords"]:
            if kw in title_text:
                score += 3
            elif kw in combined:
                score += 1
        # Mild tie-breaker only if content already matched something
        if score > 0 and any(h in fname for h in cfg["filename_hints"]):
            score += 1
        if score > best_score:
            best_score = score
            best_key = key

    # Require a confident content match (at least 2 points)
    return best_key if best_score >= 2 else None


def guess_form_key_from_filename(filename: str) -> Optional[str]:
    """Fallback matcher used only when live Gemini extraction fails on a sample file."""
    fname = (filename or "").lower()
    for key, cfg in SUPPORTED_FORMS.items():
        if any(h in fname for h in cfg["filename_hints"]):
            return key
    return None


def load_cached_form_json(form_key: str) -> Optional[FormStructure]:
    cfg = SUPPORTED_FORMS.get(form_key)
    if not cfg:
        return None
    for rel_path in cfg["sample_json_candidates"]:
        path = ROOT_DIR / rel_path
        if path.exists():
            raw = json.loads(path.read_text(encoding="utf-8"))
            return FormStructure(
                form_title=raw["form_title"],
                fields=[FormField(**item) for item in raw["fields"]],
            )
    return None


def build_advisory_instruction_en(field: FormField) -> str:
    """
    Plain-English prompt for one field. The worker answers in their own
    language (voice or typing); Bondhu translates the answer to English and
    writes it onto the form. Bondhu never signs or submits anything.
    """
    label = field.label_en.strip()
    low = label.lower()
    src = (field.source_text or "").lower()

    if field.field_type == "signature":
        base = "Bondhu leaves this blank. Sign here yourself, by hand, after you check the printed form."
    elif field.field_type == "date":
        if "birth" in low:
            base = "Give your date of birth (day, month, year), exactly as on your passport."
        elif "issue" in low:
            base = "Give the date your passport/travel document was issued (day, month, year)."
        elif "expiry" in low:
            base = "Give the date your passport/travel document expires (day, month, year)."
        else:
            base = "Pick the date to write here. If this is next to your signature, use the day you sign."
    elif field.field_type == "checkbox":
        if "yes" in src and "no" in src or any(c in src for c in ("\uf0a3", "\u25a1", "\u2610")):
            base = f"Have you ever had: {label}? Answer Yes or No."
        else:
            base = f"Answer Yes or No: does '{label}' apply to you?"
    elif field.field_type == "choice":
        if "sex" in low:
            base = "Choose Male or Female."
        elif "marital" in low:
            base = "Choose your marital status (e.g. Single, Married)."
        elif label.endswith("?"):
            base = f"Answer Yes or No: {label}"
        else:
            base = f"Choose the option that applies to you for '{label}'."
    elif field.field_type == "number":
        if "cm" in src or "height" in low:
            base = "Give your height in centimetres (cm)."
        elif "kg" in src or "weight" in low:
            base = "Give your weight in kilograms (kg)."
        elif "month" in src or "duration" in low:
            base = "Give the number of months you are applying for."
        else:
            base = f"Give the number for '{label}'."
    else:
        if "email" in low:
            base = "Give an email address you check, so MOM can contact you about this application."
        elif "travel document" in low or "passport" in low:
            base = "Give your passport / travel document number exactly as printed on your passport."
        elif "fin" in low:
            base = "Give the FIN number on your Singapore work pass card (say N.A if you do not have one)."
        elif "alias" in low:
            base = "Give your alias only if another name is printed on your passport; otherwise say N.A."
        elif "name" in low:
            base = f"Give the full name for '{label}' exactly as printed on the passport (no Mr/Ms)."
        elif "if yes" in low or "details" in low:
            base = "Say briefly what happened and when."
        else:
            base = f"Give your answer for '{label}'."

    if field.depends_on:
        return f"{base} Condition: {field.depends_on}."
    return base


def parse_choice_options(field: FormField) -> list[str]:
    """Options printed on the form for a choice field, e.g. 'Sex: *Male / Female' -> ['Male', 'Female']."""
    if field.field_type != "choice":
        return []
    text = field.source_text or ""
    if ":" in text:
        text = text.split(":", 1)[1]
    parts = [p.strip(" *_\t") for p in text.split("/")]
    parts = [p for p in parts if p and len(p) <= 40]
    if len(parts) >= 2:
        return parts
    if field.label_en.strip().endswith("?"):
        return ["Yes", "No"]
    return []


def _translate_strings_azure(
    texts: list[str], target_azure_code: str
) -> tuple[dict[str, str], str, Optional[str]]:
    """
    Batch-translate unique English strings using XY's AzureTranslator.
    Returns (mapping, status, note).
    """
    unique = [t for t in dict.fromkeys(texts) if t and t.strip()]
    if target_azure_code == "en" or not unique:
        return {t: t for t in unique}, "original", None

    result: dict[str, str] = {}
    missing: list[str] = []
    for text in unique:
        cached = _TRANSLATION_CACHE.get((target_azure_code, text))
        if cached is not None:
            result[text] = cached
        else:
            missing.append(text)

    if not missing:
        return result, "azure_cached", None

    import os
    raw_key = os.getenv("AZURE_TRANSLATOR_KEY", "").strip()
    if not raw_key or any(t in raw_key.lower() for t in ("your", "paste", "replace", "<")):
        for text in missing:
            result[text] = text
        return (
            result,
            "fallback",
            "Azure Translator is not configured in .env yet (showing English guide until AZURE_TRANSLATOR_KEY is added).",
        )

    try:
        translator = AzureTranslator()
        # Azure Translator v3 supports up to 100 elements & ~50k chars per batch;
        # use conservative chunks of 25 items.
        for i in range(0, len(missing), 25):
            chunk = missing[i : i + 25]
            translated_chunk = translator.translate_batch(
                chunk, target_language=target_azure_code
            )
            for orig, trans in zip(chunk, translated_chunk):
                _TRANSLATION_CACHE[(target_azure_code, orig)] = trans
                result[orig] = trans
        return result, "azure", None
    except Exception as exc:
        logger.warning("Azure Translator unavailable (%s); falling back to English.", exc)
        for text in missing:
            result[text] = text
        return (
            result,
            "fallback",
            "Azure Translator is not configured in .env yet (showing English guide until AZURE_TRANSLATOR_KEY is added).",
        )


def build_step_guide(
    form: FormStructure,
    form_key: str,
    language_code: str = "bn",
    source: str = "gemini",
) -> dict[str, Any]:
    """
    Build the advisory step-by-step filling guide from a FormStructure and
    translate all user-facing step text via XY's AzureTranslator when needed.
    """
    form_cfg = SUPPORTED_FORMS[form_key]
    lang_cfg = get_language(language_code) or LANGUAGE_BY_CODE["en"]
    target_azure = lang_cfg["azure_code"]

    ordered_fields = sorted(form.fields, key=lambda f: f.order)
    skip_roles = set(form_cfg.get("skip_roles", NON_WORKER_ROLES))

    worker_fields: list[FormField] = []
    skip_fields: list[FormField] = []

    for f in ordered_fields:
        if f.filled_by in skip_roles:
            skip_fields.append(f)
        else:
            worker_fields.append(f)

    # Group sections in order of first appearance
    sections_map: dict[str, dict[str, Any]] = {}
    for f in ordered_fields:
        sec_name = f.section.strip() or "General"
        is_skip = f.filled_by in skip_roles
        if sec_name not in sections_map:
            sections_map[sec_name] = {
                "name_en": sec_name,
                "is_skip": is_skip,
                "field_count": 0,
                "filled_by": f.filled_by,
            }
        sections_map[sec_name]["field_count"] += 1
        # If any field in the section is for the worker, mark section active
        if not is_skip:
            sections_map[sec_name]["is_skip"] = False

    sections = list(sections_map.values())

    # Prepare English advisory step items
    raw_steps: list[dict[str, Any]] = []
    for idx, f in enumerate(worker_fields, start=1):
        raw_steps.append(
            {
                "step_number": idx,
                "field_order": f.order,
                "section_en": f.section,
                "label_en": f.label_en,
                "field_type": f.field_type,
                "filled_by": f.filled_by,
                "source_text": f.source_text,
                "depends_on_en": f.depends_on,
                "instruction_en": build_advisory_instruction_en(f),
                "options": parse_choice_options(f),
            }
        )

    # Collect all strings for one batched Azure translation call
    advisory_notice_en = (
        "Bondhu helps you prepare your answers in English. You check them, "
        "sign by hand and hand in the form yourself. Bondhu never submits anything."
    )
    strings_to_translate: list[str] = [
        form.form_title,
        advisory_notice_en,
        form_cfg["tip_en"],
        form_cfg["skip_label_en"],
    ]
    for sec in sections:
        strings_to_translate.append(sec["name_en"])
    for step in raw_steps:
        strings_to_translate.append(step["label_en"])
        strings_to_translate.append(step["instruction_en"])
        if step["depends_on_en"]:
            strings_to_translate.append(step["depends_on_en"])

    tmap, translation_status, translation_note = _translate_strings_azure(
        strings_to_translate, target_azure
    )

    def tr(text: Optional[str]) -> Optional[str]:
        if not text:
            return text
        return tmap.get(text, text)

    translated_sections = [
        {
            **sec,
            "name_translated": tr(sec["name_en"]),
        }
        for sec in sections
    ]

    translated_steps = [
        {
            **step,
            "section_translated": tr(step["section_en"]),
            "label_translated": tr(step["label_en"]),
            "instruction_translated": tr(step["instruction_en"]),
            "depends_on_translated": tr(step["depends_on_en"]),
        }
        for step in raw_steps
    ]

    return {
        "success": True,
        "supported": True,
        "wip": False,
        "source": source,
        "form_key": form_key,
        "issuer": form_cfg["issuer"],
        "display_name_en": form_cfg["display_name_en"],
        "display_name_bn": form_cfg["display_name_bn"],
        "form_title_en": form.form_title,
        "form_title_translated": tr(form.form_title),
        "language": lang_cfg["code"],
        "language_name": lang_cfg["name"],
        "language_en": lang_cfg["en"],
        "translation_status": translation_status,
        "translation_note": translation_note,
        "advisory_notice_en": advisory_notice_en,
        "advisory_notice_translated": tr(advisory_notice_en),
        "tip_en": form_cfg["tip_en"],
        "tip_translated": tr(form_cfg["tip_en"]),
        "skip_label_en": form_cfg["skip_label_en"],
        "skip_label_translated": tr(form_cfg["skip_label_en"]),
        "worker_step_count": len(translated_steps),
        "skip_field_count": len(skip_fields),
        "sections": translated_sections,
        "steps": translated_steps,
    }
