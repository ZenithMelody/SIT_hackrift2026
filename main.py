# py -m pip install -r requirements.txt

import json
import os
import time
from pathlib import Path
from typing import List, Literal, Optional

from dotenv import load_dotenv
from google import genai
from google.genai import errors, types
from pydantic import BaseModel

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")
MODEL = os.getenv("GEMINI_MODEL") or os.getenv("GEMINI_MODELS") or "gemini-3.5-flash-lite"

INPUT_DIR = BASE_DIR / "input"
OUTPUT_DIR = BASE_DIR / "output"
MIME = {".pdf": "application/pdf", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg"}


class FormField(BaseModel):
    order: int
    section: str
    label_en: str
    field_type: Literal["text", "date", "number", "checkbox", "choice", "signature"]
    filled_by: Literal["worker", "doctor", "sponsor", "official", "unclear"]
    source_text: str
    depends_on: Optional[str] = None


class FormStructure(BaseModel):
    form_title: str
    fields: List[FormField]

# prompt to send to Gemini API
gemini_txt = """
You are reading a BLANK form that a migrant worker or applicant in Singapore may need to complete.
List every fillable field exactly as the form shows it.

Rules:
1. Output only fields printed on this form. Do not add, rename, split or merge fields.
   If the form has one "Name" field, output one field, not first name and last name.
2. Order fields in the order a person should fill them: by section, then item number.
   For two-column tables, follow the item numbers, not the page position.
3. Set filled_by to "worker", "doctor", "sponsor", "official", or "unclear" (if the form does not say).
   Include doctor-only, sponsor-only, or official-only fields, marked accordingly.
4. If a field applies only after another answer (e.g. "if yes, give details"),
   set depends_on to a short description of that condition.
5. source_text must be copied exactly from the form. Do not translate.
6. Do not fill in answers. Do not give advice.
"""


def extract_form_structure(
    data: bytes,
    mime_type: str,
    model: Optional[str] = None,
) -> tuple[FormStructure, float]:
    """Send a blank form image or PDF to Gemini and return (FormStructure, seconds)."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("Missing GEMINI_API_KEY in .env")

    active_model = model or os.getenv("GEMINI_MODEL") or os.getenv("GEMINI_MODELS") or MODEL
    client = genai.Client(api_key=api_key)
    form_part = types.Part.from_bytes(data=data, mime_type=mime_type)
    start = time.time()
    result = None
    last_error: Optional[Exception] = None

    for attempt in range(3):  # retry only when Google is busy
        try:
            result = client.models.generate_content(
                model=active_model,
                contents=[form_part, gemini_txt],
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=FormStructure,
                    temperature=0,
                ),
            )
            break
        except errors.APIError as e:
            last_error = e
            print(f"  error {e.code}: {str(e)[:100]}")
            if e.code not in (429, 503):
                break
            print(f"  retry {attempt + 1}/3 in 3s...")
            time.sleep(3)

    if result is None:
        raise RuntimeError(f"Gemini extraction failed: {last_error}")

    seconds = round(time.time() - start, 1)
    form = result.parsed or FormStructure.model_validate_json(result.text)
    return form, seconds


def main() -> None:
    OUTPUT_DIR.mkdir(exist_ok=True)

    for path in sorted(INPUT_DIR.iterdir()):
        if path.suffix.lower() not in MIME:
            continue
        print(f"\n=== {path.name} ({MODEL}) ===")

        try:
            form, seconds = extract_form_structure(
                data=path.read_bytes(),
                mime_type=MIME[path.suffix.lower()],
            )
        except Exception as exc:
            print(f"  FAILED: {exc}")
            continue

        print(f"  {form.form_title}: {len(form.fields)} fields, {seconds}s")
        for f in sorted(form.fields, key=lambda x: x.order):
            dep = f"  [{f.depends_on}]" if f.depends_on else ""
            print(f"  {f.order:>3}  {f.filled_by:<7} {f.section:<10} {f.label_en}{dep}")

        out = {"model": MODEL, "seconds": seconds, **form.model_dump()}
        (OUTPUT_DIR / f"{path.stem}.json").write_text(json.dumps(out, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()