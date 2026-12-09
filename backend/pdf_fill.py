"""
Write a worker's English answers onto the SAME form PDF they uploaded.

- PDFs with fillable boxes (AcroForm, e.g. the Visit Pass form): fill those boxes.
- Flat digital PDFs (e.g. the MOM medical form): find each field's printed label
  on the page and write the answer next to it, tick Yes/No boxes, and circle the
  chosen option (e.g. Male / Female).
- Photos of paper forms (stretch goal): return a clean English answer sheet laid
  out in the form's own order instead.

Signatures are always left blank: the worker signs by hand. Nothing is stored.
"""

from __future__ import annotations

import difflib
import re
from typing import Any, Optional

import pymupdf

INK = (0.05, 0.16, 0.55)          # dark blue, like a pen
FONT = "helv"
BOX_CHARS = set("□☐❑❏▢")
PRIVATE_OR_BOX = re.compile(r"[-□☐❑❏▢]")


# ----------------------------------------------------------------- helpers
def _latin(text: str) -> str:
    """Helvetica only has Latin glyphs; keep the PDF readable."""
    text = (text or "").replace("–", "-").replace("—", "-").replace("’", "'")
    return "".join(ch if ord(ch) < 256 else "?" for ch in text).strip()


def _search_key(item: dict[str, Any]) -> list[str]:
    """Text to look for on the page, best guess first."""
    keys: list[str] = []
    src = PRIVATE_OR_BOX.sub(" ", item.get("source_text") or "")
    src = re.split(r"_{2,}", src)[0]
    if item.get("field_type") == "choice" and ":" in src:
        src = src.split(":", 1)[0] + ":"
    src = re.sub(r"^\s*\d+[a-z]?[.)]?\s+", "", src).strip(" \t*")
    src = re.sub(r"\s{2,}", " ", src)
    if len(src) >= 2:
        keys.append(src)
        if src.endswith(":") or src.endswith("."):
            keys.append(src[:-1])
    label = (item.get("label_en") or "").strip()
    if label and label not in keys:
        keys.append(label)
    return keys


class _Cursor:
    """Remembers where the last field was found, so repeated words like 'Date' land in order."""

    def __init__(self) -> None:
        self.page = 0
        self.y = -1.0

    def pick(self, hits: list[tuple[int, pymupdf.Rect]]) -> Optional[tuple[int, pymupdf.Rect]]:
        if not hits:
            return None
        hits = sorted(hits, key=lambda h: (h[0], round(h[1].y0), h[1].x0))
        for pno, r in hits:
            if (pno, r.y0) >= (self.page, self.y - 3):
                return pno, r
        return hits[0]

    def move(self, pno: int, r: pymupdf.Rect) -> None:
        self.page, self.y = pno, r.y0


def _find(doc: pymupdf.Document, item: dict[str, Any], cursor: _Cursor):
    for key in _search_key(item):
        hits = [(pno, r) for pno in range(doc.page_count) for r in doc[pno].search_for(key)]
        found = cursor.pick(hits)
        if found:
            return found
    return None


def _line_words(page: pymupdf.Page, r: pymupdf.Rect, tol: float = 4.0):
    cy = (r.y0 + r.y1) / 2
    return [w for w in page.get_text("words") if abs((w[1] + w[3]) / 2 - cy) < tol]


def _boxes_right_of(page: pymupdf.Page, r: pymupdf.Rect, max_dx: float = 220) -> list[pymupdf.Rect]:
    boxes = []
    for w in _line_words(page, r):
        if w[0] >= r.x1 - 1 and w[0] - r.x1 < max_dx and any(ch in BOX_CHARS for ch in w[4]):
            # one "word" can hold two boxes; split it evenly
            n = sum(ch in BOX_CHARS for ch in w[4])
            width = (w[2] - w[0]) / max(1, len(w[4]))
            for i, ch in enumerate(w[4]):
                if ch in BOX_CHARS:
                    x0 = w[0] + i * width
                    boxes.append(pymupdf.Rect(x0, w[1], x0 + width, w[3]))
            if n == 0:
                boxes.append(pymupdf.Rect(w[:4]))
    return sorted(boxes, key=lambda b: b.x0)


def _write(page: pymupdf.Page, x: float, r: pymupdf.Rect, text: str, max_x: Optional[float] = None) -> None:
    text = _latin(text)
    if not text:
        return
    right = max_x if max_x else page.rect.width - 18
    # stop before the next printed word on the same line (ignore fill-in underscores)
    for w in sorted(_line_words(page, r), key=lambda w: w[0]):
        if w[0] > x + 2 and not set(w[4]) <= set("_.:") and not any(ch in BOX_CHARS for ch in w[4]):
            right = min(right, w[0] - 3)
            break
    width = max(10.0, right - x)
    size = 9.0
    while size > 5.5 and pymupdf.get_text_length(text, fontname=FONT, fontsize=size) > width:
        size -= 0.5
    if pymupdf.get_text_length(text, fontname=FONT, fontsize=size) > width:
        # too long for the line: write it just below, wrapped
        box = pymupdf.Rect(r.x0, r.y1 + 1, page.rect.width - 18, r.y1 + 30)
        page.insert_textbox(box, text, fontname=FONT, fontsize=7, color=INK)
        return
    page.insert_text((x, r.y1 - 1.6), text, fontname=FONT, fontsize=size, color=INK)


def _tick(page: pymupdf.Page, box: pymupdf.Rect) -> None:
    b = pymupdf.Rect(box.x0 + 1, box.y0 + 1.5, box.x1 - 1, box.y1 - 1.5)
    page.draw_line(b.tl, b.br, color=INK, width=1.3)
    page.draw_line(b.bl, b.tr, color=INK, width=1.3)


def _circle(page: pymupdf.Page, r: pymupdf.Rect) -> None:
    page.draw_oval(pymupdf.Rect(r.x0 - 3, r.y0 - 2, r.x1 + 3, r.y1 + 2), color=INK, width=1.1)


# ------------------------------------------------------------ AcroForm path
def _norm(s: str) -> str:
    s = re.sub(r"([a-z])([A-Z])", r"\1 \2", s or "")
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def _fill_widgets(doc: pymupdf.Document, items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Fill matching AcroForm boxes. Returns the answers that found no box."""
    pages = [doc[pno] for pno in range(doc.page_count)]  # keep pages alive while widgets are in use
    widgets = [(page.number, w) for page in pages for w in page.widgets()]
    if not widgets:
        return items
    used: set[int] = set()
    left: list[dict[str, Any]] = []
    for item in items:
        target = _norm(item.get("label_en", ""))
        best, best_score = None, 0.0
        for i, (_, w) in enumerate(widgets):
            if i in used:
                continue
            name = _norm(f"{w.field_label or ''} {w.field_name or ''}")
            score = difflib.SequenceMatcher(None, target, name).ratio()
            if target and target in name:
                score = max(score, 0.9)
            if score > best_score:
                best, best_score = i, score
        if best is None or best_score < 0.6:
            left.append(item)
            continue
        _, w = widgets[best]
        answer = _latin(item.get("answer_en", ""))
        value = (item.get("value") or "").lower()
        try:
            if w.field_type == pymupdf.PDF_WIDGET_TYPE_CHECKBOX:
                w.field_value = w.on_state() if value == "yes" else "Off"
            elif w.field_type in (pymupdf.PDF_WIDGET_TYPE_COMBOBOX, pymupdf.PDF_WIDGET_TYPE_LISTBOX):
                choices = [c if isinstance(c, str) else c[0] for c in (w.choice_values or [])]
                low = answer.lower()
                contains = [c for c in choices if low and low in c.lower()]
                match = contains or difflib.get_close_matches(answer, choices, n=1, cutoff=0.5)
                if not match:
                    left.append(item)
                    continue
                w.field_value = match[0]
            elif w.field_type == pymupdf.PDF_WIDGET_TYPE_TEXT:
                w.field_value = answer
            else:
                left.append(item)
                continue
            w.update()
            used.add(best)
        except Exception:
            left.append(item)
    return left


# --------------------------------------------------------- flat PDF overlay
def _overlay(doc: pymupdf.Document, items: list[dict[str, Any]]) -> int:
    cursor = _Cursor()
    last_checkbox: Optional[tuple[int, pymupdf.Rect, list[pymupdf.Rect]]] = None
    written = 0
    for item in items:
        ftype = item.get("field_type")
        label_low = (item.get("label_en") or "").lower()
        answer = item.get("answer_en") or ""
        value = (item.get("value") or "").lower()

        # "If yes, give brief details" belongs on the row of the Yes/No question before it
        if ftype == "text" and "if yes" in label_low and last_checkbox:
            pno, r, boxes = last_checkbox
            if answer.strip():
                page = doc[pno]
                x = (boxes[-1].x1 + 6) if boxes else r.x1 + 6
                _write(page, x, r, answer)
                written += 1
            continue

        found = _find(doc, item, cursor)
        if not found:
            continue
        pno, r = found
        cursor.move(pno, r)
        page = doc[pno]

        if ftype == "checkbox":
            boxes = _boxes_right_of(page, r)
            last_checkbox = (pno, r, boxes)
            if value in ("yes", "no"):
                if len(boxes) >= 2:
                    _tick(page, boxes[0] if value == "yes" else boxes[1])
                elif len(boxes) == 1 and value == "yes":
                    _tick(page, boxes[0])
                else:
                    _write(page, r.x1 + 6, r, "Yes" if value == "yes" else "No")
                written += 1
            continue

        if ftype == "choice" and answer:
            line = pymupdf.Rect(r.x0, r.y0 - 2, page.rect.width, r.y1 + 2)
            opts = [h for h in page.search_for(_latin(answer), clip=line)]
            if opts:
                _circle(page, sorted(opts, key=lambda o: o.x0)[0])
            else:
                _write(page, r.x1 + 4, r, answer)
            written += 1
            continue

        if ftype == "signature" or not answer.strip():
            continue

        _write(page, r.x1 + 4, r, answer)
        written += 1
    return written


def _stamp(doc: pymupdf.Document) -> None:
    page = doc[0]
    note = "Answers prepared with Bondhu from the worker's own words. Please check, then sign by hand."
    page.insert_text((18, page.rect.height - 6), note, fontname=FONT, fontsize=6, color=(0.35, 0.35, 0.35))


def fill_pdf(pdf_bytes: bytes, items: list[dict[str, Any]]) -> bytes:
    doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
    items = sorted(items, key=lambda i: i.get("field_order") or i.get("step_number") or 0)
    to_place = [i for i in items if i.get("field_type") != "signature"]
    leftover = _fill_widgets(doc, to_place)
    _overlay(doc, leftover)
    _stamp(doc)
    out = doc.tobytes(garbage=3, deflate=True)
    doc.close()
    return out


def answer_sheet_pdf(title: str, items: list[dict[str, Any]]) -> bytes:
    """Clean English answer sheet in the form's own order (used for photos of paper forms)."""
    doc = pymupdf.open()
    page = doc.new_page(width=595, height=842)
    y = 48

    def new_page():
        nonlocal page, y
        page = doc.new_page(width=595, height=842)
        y = 48

    page.insert_textbox(pymupdf.Rect(40, y, 555, y + 40), _latin(title or "Form answers"), fontname="hebo", fontsize=14)
    y += 34
    page.insert_text((40, y), "Answers prepared with Bondhu. Copy them onto the paper form, check, then sign by hand.",
                     fontname=FONT, fontsize=8, color=(0.35, 0.35, 0.35))
    y += 18
    section = None
    for item in sorted(items, key=lambda i: i.get("field_order") or i.get("step_number") or 0):
        if y > 790:
            new_page()
        if item.get("section_en") != section:
            section = item.get("section_en")
            y += 6
            page.draw_rect(pymupdf.Rect(40, y, 555, y + 16), color=None, fill=(0.93, 0.93, 0.91))
            page.insert_text((46, y + 11.5), _latin(section or ""), fontname="hebo", fontsize=9)
            y += 22
        label = _latin(item.get("label_en", ""))
        if item.get("field_type") == "signature":
            answer = "(sign by hand)"
        elif item.get("field_type") == "checkbox":
            answer = {"yes": "Yes", "no": "No"}.get((item.get("value") or "").lower(), "")
        else:
            answer = _latin(item.get("answer_en", ""))
        page.insert_textbox(pymupdf.Rect(40, y, 250, y + 30), label, fontname=FONT, fontsize=9)
        used = page.insert_textbox(pymupdf.Rect(255, y, 555, y + 40), answer or "-", fontname=FONT, fontsize=9, color=INK)
        lines = max(1, int((40 - max(used, 0)) // 11)) if used >= 0 else 3
        y += max(16, lines * 11 + 5)
        page.draw_line((40, y - 3), (555, y - 3), color=(0.85, 0.85, 0.82), width=0.5)
    out = doc.tobytes(garbage=3, deflate=True)
    doc.close()
    return out
