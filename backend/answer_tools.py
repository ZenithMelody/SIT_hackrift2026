"""
Turn a worker's answers (spoken or typed in their own language) into short
English text for the form. Names, numbers and dates are kept exactly as given;
only words are translated, using XY's AzureTranslator.
"""

from __future__ import annotations

import logging
import os
import re
from typing import Any

from orc_main import AzureTranslator

logger = logging.getLogger(__name__)

_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯௦௧௨௩௪௫௬௭௮௯၀၁၂၃၄၅၆၇၈၉०१२३४५६७८९",
                        "0123456789" * 4)
_NON_LATIN = re.compile(r"[^\x00-\x7f -ɏ]")


def normalise_digits(text: str) -> str:
    return (text or "").translate(_DIGITS).strip()


def _azure_ready() -> bool:
    key = os.getenv("AZURE_TRANSLATOR_KEY", "").strip()
    return bool(key) and not any(t in key.lower() for t in ("your", "paste", "replace", "<"))


def translate_answers(items: list[dict[str, Any]], language: str) -> dict[str, Any]:
    """items: [{id, text, field_type}] -> {items: [{id, english}], translated, note}"""
    out: dict[str, str] = {}
    to_translate: list[tuple[str, str]] = []
    for item in items:
        item_id = str(item.get("id"))
        text = normalise_digits(str(item.get("text") or ""))
        if not text:
            out[item_id] = ""
        elif item.get("field_type") in ("number", "date") or not _NON_LATIN.search(text):
            out[item_id] = text           # already English / just numbers: keep exactly
        else:
            to_translate.append((item_id, text))

    note = None
    if to_translate:
        if language == "en" or not _azure_ready():
            note = "Azure Translator is not set up in .env, so answers were kept as typed."
            for item_id, text in to_translate:
                out[item_id] = text
        else:
            try:
                translator = AzureTranslator()
                texts = [t for _, t in to_translate]
                english: list[str] = []
                for i in range(0, len(texts), 25):
                    english += translator.translate_batch(
                        texts[i:i + 25], target_language="en", source_language=language
                    )
                for (item_id, _), en in zip(to_translate, english):
                    out[item_id] = en.strip()
            except Exception as exc:  # keep the app usable if Azure is down
                logger.warning("Answer translation failed: %s", exc)
                note = "Could not reach Azure Translator, so answers were kept as typed."
                for item_id, text in to_translate:
                    out[item_id] = text

    return {
        "success": True,
        "translated": bool(to_translate) and note is None,
        "note": note,
        "items": [{"id": k, "english": v} for k, v in out.items()],
    }
