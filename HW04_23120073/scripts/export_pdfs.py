# -*- coding: utf-8 -*-
"""Export HW04_23120073 Markdown reports to clean A4 PDFs via Playwright Chromium."""
import os
import re
from urllib.parse import unquote, quote
import markdown
from playwright.sync_api import sync_playwright

HW_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

CSS_STYLE = """
@page { size: A4; margin: 14mm 14mm 14mm 14mm; }
body {
  font-family: "Segoe UI", Arial, Helvetica, sans-serif;
  font-size: 10.5pt;
  line-height: 1.55;
  color: #1f2937;
  max-width: 100%;
}
h1 { font-size: 18pt; color: #111827; border-bottom: 2px solid #2563eb; padding-bottom: 6px; margin-top: 0; }
h2 { font-size: 13.5pt; color: #1d4ed8; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; margin-top: 18px; }
h3 { font-size: 11.5pt; color: #1f2937; margin-top: 14px; }
table { border-collapse: collapse; width: 100%; margin: 10px 0 14px 0; font-size: 9pt; page-break-inside: auto; }
tr { page-break-inside: avoid; }
th, td { border: 1px solid #d1d5db; padding: 6px 8px; text-align: left; vertical-align: top; }
th { background-color: #eff6ff; color: #1e3a8a; font-weight: 600; }
tr:nth-child(even) td { background-color: #f9fafb; }
code { background: #f3f4f6; padding: 1px 4px; border-radius: 3px; font-family: Consolas, monospace; font-size: 9pt; }
pre { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 5px; padding: 10px; overflow-x: auto; font-size: 8.5pt; }
pre code { background: none; padding: 0; }
blockquote { border-left: 3px solid #2563eb; margin: 10px 0; padding: 6px 12px; background: #f8fafc; color: #374151; }
img { max-width: 100%; height: auto; border: 1px solid #d1d5db; border-radius: 4px; margin: 8px 0; }
"""


def md_to_pdf(md_name: str, pdf_name: str, landscape: bool = False):
    md_path = os.path.join(HW_DIR, md_name)
    pdf_path = os.path.join(HW_DIR, pdf_name)
    with open(md_path, "r", encoding="utf-8") as f:
        text = f.read()

    # Convert relative image paths to absolute file:/// URLs so Chromium loads them
    def fix_img(m):
        alt, rel = m.group(1), m.group(2)
        if rel.startswith(("http://", "https://", "file:///")):
            return m.group(0)
        abs_p = os.path.abspath(os.path.join(HW_DIR, unquote(rel))).replace("\\", "/")
        return f"![{alt}](file:///{quote(abs_p, safe='/:')})"

    text = re.sub(r"!\[([^\]]*)\]\(([^)]+)\)", fix_img, text)
    html_body = markdown.markdown(text, extensions=["tables", "fenced_code", "sane_lists"])

    full_html = f"""<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<style>{CSS_STYLE}</style>
</head>
<body>
{html_body}
</body>
</html>"""

    temp_html = md_path + ".temp.html"
    with open(temp_html, "w", encoding="utf-8") as f:
        f.write(full_html)

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        page.goto("file:///" + temp_html.replace("\\", "/"), wait_until="networkidle")
        page.pdf(
            path=pdf_path,
            format="A4",
            landscape=landscape,
            print_background=True,
            margin={"top": "12mm", "bottom": "12mm", "left": "12mm", "right": "12mm"},
        )
        browser.close()

    if os.path.exists(temp_html):
        os.remove(temp_html)
    print(f"[OK] {pdf_path} ({os.path.getsize(pdf_path):,} bytes)")


if __name__ == "__main__":
    md_to_pdf("Report.md", "Report.pdf", landscape=False)
    md_to_pdf("AI_Critique_and_AI_Audit_Report.md", "AI_Critique_and_AI_Audit_Report.pdf", landscape=False)
    md_to_pdf("bug_report.md", "bug_report.pdf", landscape=False)
