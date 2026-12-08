
from reportlab.lib.pagesizes import A4
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer
)
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.enums import TA_LEFT
from xml.sax.saxutils import escape
from pathlib import Path

# Update this to your downloaded font location
BASE_DIR = Path(__file__).resolve().parent
FONT_PATH =  BASE_DIR / "fonts" / "NotoSansSC-Regular.ttf"

# Check whether font exists
if not FONT_PATH.exists():    
    raise FileNotFoundError(        
        f"Chinese font not found: {FONT_PATH}"
    )

pdfmetrics.registerFont(
    TTFont("ChineseFont", FONT_PATH)
)

styles = getSampleStyleSheet()

styles["Normal"].fontName = "ChineseFont"
styles["Normal"].fontSize = 11
styles["Normal"].leading = 18
styles["Normal"].alignment = TA_LEFT

styles["Title"].fontName = "ChineseFont"

input_file = Path("output/medical_form_chinese.txt")
output_file = Path("output/medical_form_chinese.pdf")

text = input_file.read_text(encoding="utf-8")

doc = SimpleDocTemplate(
    str(output_file),
    pagesize=A4
)

story = []

story.append(
    Paragraph("中文医疗表格", styles["Title"])
)

story.append(Spacer(1, 20))

for line in text.splitlines():

    if line.strip():
        story.append(
            Paragraph(
                escape(line),
                styles["Normal"]
            )
        )
    else:
        story.append(Spacer(1, 8))

doc.build(story)

print("Chinese PDF generated:", output_file)
