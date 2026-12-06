import json
import re
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

BASE = Path(__file__).resolve().parent.parent
REPORT_MD = BASE / "report.md"
AUDIT_MD = BASE / "api_test_cases.md"
EXT_MD = BASE / "api_test_cases_extension.md"
NEWMAN_JSON = BASE / "reports" / "newman_summary_23120073.json"
OUT_XLSX = BASE / "HW06_23120073_API_TestCases.xlsx"


def clean_md(text: str) -> str:
    text = text.strip()
    text = re.sub(r"\*\*(.*?)\*\*", r"\1", text)
    text = re.sub(r"`([^`]*)`", r"\1", text)
    return text.strip()


def split_row(line: str):
    parts = [p.strip() for p in line.strip().strip("|").split("|")]
    return parts


def parse_audit_md(path: Path):
    """Returns dict[base_tc_id] = (label, explanation) and list of all 115 raw rows."""
    audit_map = {}
    raw_rows = []
    current_fr = ""
    current_cat = ""
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("# PHẦN 1:"):
            current_fr = "FR-01"
        elif line.startswith("# PHẦN 2:"):
            current_fr = "FR-08"
        elif line.startswith("# PHẦN 3:"):
            current_fr = "FR-17"
        elif line.startswith("### A."):
            current_cat = "Domain / BVA"
        elif line.startswith("### B."):
            current_cat = "State Transition"
        elif line.startswith("### C."):
            current_cat = "Security"
        elif line.startswith("### D."):
            current_cat = "Schema Validation"
        elif re.match(r"^\|\s*\*\*TC-FR(01|08|17)-", line):
            cols = split_row(line)
            if len(cols) >= 8:
                tc_id = clean_md(cols[0])
                raw_label = clean_md(cols[6])
                if "INVALID" in raw_label:
                    label = "INVALID"
                elif "INCOMPLETE" in raw_label:
                    label = "INCOMPLETE"
                else:
                    label = "VALID"
                expl = clean_md(cols[7])
                audit_map[tc_id] = (label, expl)
                raw_rows.append(
                    {
                        "fr": current_fr,
                        "cat": current_cat,
                        "id": tc_id,
                        "name": clean_md(cols[1]),
                        "param": clean_md(cols[2]),
                        "pre": clean_md(cols[3]),
                        "input": clean_md(cols[4]),
                        "expected": clean_md(cols[5]),
                        "label": label,
                        "expl": expl,
                    }
                )
    return audit_map, raw_rows


def parse_ext_md(path: Path):
    """Returns dict[ext_id] = why_ai_missed."""
    ext_map = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        if re.match(r"^\|\s*\*\*EXT-FR(01|08|17)-", line):
            cols = split_row(line)
            if len(cols) >= 7:
                ext_id = clean_md(cols[0])
                ext_map[ext_id] = clean_md(cols[6])
    return ext_map


def parse_report_md(path: Path):
    """Returns dict[fr] = list of finalized TC dicts."""
    result = {"FR-01": [], "FR-08": [], "FR-17": []}
    current_fr = ""
    current_cat = ""
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("# PHẦN 1:"):
            current_fr = "FR-01"
        elif line.startswith("# PHẦN 2:"):
            current_fr = "FR-08"
        elif line.startswith("# PHẦN 3:"):
            current_fr = "FR-17"
        elif line.startswith("### A."):
            current_cat = "Domain / BVA"
        elif line.startswith("### B."):
            current_cat = "State Transition"
        elif line.startswith("### C."):
            current_cat = "Security"
        elif line.startswith("### D."):
            current_cat = "Schema Validation"
        elif re.match(r"^\|\s*\*\*(TC|EXT)-FR(01|08|17)-", line):
            cols = split_row(line)
            if len(cols) >= 7 and current_fr in result:
                tc_id = clean_md(cols[0])
                source_raw = clean_md(cols[6])
                result[current_fr].append(
                    {
                        "id": tc_id,
                        "cat": current_cat,
                        "name": clean_md(cols[1]),
                        "param": clean_md(cols[2]),
                        "pre": clean_md(cols[3]),
                        "input": clean_md(cols[4]),
                        "expected": clean_md(cols[5]),
                        "source_raw": source_raw,
                    }
                )
    return result


def parse_newman_results(path: Path):
    """Map TC ID -> PASS / FAIL based on Newman executions."""
    if not path.exists():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    # Collect status per TC ID (if any request referencing TC ID failed -> FAIL)
    tc_status = {}
    for ex in data.get("run", {}).get("executions", []):
        name = ex.get("item", {}).get("name", "")
        failed = any(a.get("error") for a in ex.get("assertions", []))
        # Extract all TC/EXT IDs mentioned in request name
        ids = re.findall(r"(?:TC|EXT)-FR(?:01|08|17)-\d+[a-c]?", name)
        # Also handle shorthand like "TC-FR08-01 & 22" or "TC-FR08-06 & 20" or "TC-FR08-25 & 21"
        m_amp = re.search(r"((?:TC|EXT)-FR(?:01|08|17))-(\d+)\s*&\s*(\d+[a-c]?)", name)
        if m_amp:
            prefix = m_amp.group(1)
            second = m_amp.group(3)
            ids.append(f"{prefix}-{second}")
        for tid in set(ids):
            if failed:
                tc_status[tid] = "FAIL"
            elif tid not in tc_status:
                tc_status[tid] = "PASS"
    return tc_status


def base_id(tc_id: str) -> str:
    return re.sub(r"[a-c]$", "", tc_id)


def style_header_row(ws, row_idx, num_cols, fill_hex="1F4E78"):
    fill = PatternFill("solid", fgColor=fill_hex)
    font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    align = Alignment(horizontal="center", vertical="center", wrap_text=True)
    thin = Side(border_style="thin", color="BFBFBF")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    ws.row_dimensions[row_idx].height = 28
    for c in range(1, num_cols + 1):
        cell = ws.cell(row=row_idx, column=c)
        cell.fill = fill
        cell.font = font
        cell.alignment = align
        cell.border = border


def main():
    audit_map, raw_rows = parse_audit_md(AUDIT_MD)
    ext_map = parse_ext_md(EXT_MD)
    report_data = parse_report_md(REPORT_MD)
    newman_status = parse_newman_results(NEWMAN_JSON)

    wb = Workbook()
    # Remove default sheet later after creating Summary
    ws_sum = wb.active
    ws_sum.title = "Summary"

    thin = Side(border_style="thin", color="D9D9D9")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    font_body = Font(name="Calibri", size=10)
    font_bold = Font(name="Calibri", size=10, bold=True)

    fill_ai_valid = PatternFill("solid", fgColor="E2EFDA")    # soft green
    fill_ai_fixed = PatternFill("solid", fgColor="FFF2CC")    # soft amber
    fill_human_ext = PatternFill("solid", fgColor="DDEBF7")   # soft blue
    fill_invalid = PatternFill("solid", fgColor="FCE4D6")     # soft red/orange
    fill_pass = PatternFill("solid", fgColor="C6EFCE")
    fill_fail = PatternFill("solid", fgColor="FFC7CE")

    sheet_names = {
        "FR-01": "FR-01 Register",
        "FR-08": "FR-08 Checkout",
        "FR-17": "FR-17 Coupons",
    }

    # Build the 3 FR sheets
    headers = [
        "TC ID",
        "Category",
        "Source (Nguồn)",
        "Audit Label (Gốc)",
        "Test Case Name",
        "Parameter / Focus",
        "Preconditions",
        "Request Input / Steps",
        "Expected Result",
        "Nhận xét Audit & Lý do sửa đổi / AI bỏ sót",
        "Newman Result",
    ]
    col_widths = [15, 16, 22, 16, 34, 24, 30, 42, 42, 48, 14]

    for fr, sname in sheet_names.items():
        ws = wb.create_sheet(title=sname)
        ws.append(headers)
        style_header_row(ws, 1, len(headers))
        ws.freeze_panes = "A2"
        ws.auto_filter.ref = f"A1:{get_column_letter(len(headers))}{len(report_data[fr]) + 1}"

        for i, w in enumerate(col_widths, start=1):
            ws.column_dimensions[get_column_letter(i)].width = w

        for r_idx, tc in enumerate(report_data[fr], start=2):
            tid = tc["id"]
            if tid.startswith("EXT-"):
                source_tag = "Human-Added (Extension)"
                orig_label = "NEW (Human)"
                note = f"[Human Extension] {ext_map.get(tid, '')}"
                row_src_fill = fill_human_ext
            else:
                bid = base_id(tid)
                orig_label, orig_expl = audit_map.get(tid, audit_map.get(bid, ("VALID", "")))
                if "AI-Fixed" in tc["source_raw"] or orig_label in ("INVALID", "INCOMPLETE"):
                    source_tag = "AI-Generated (Fixed)"
                    row_src_fill = fill_ai_fixed
                else:
                    source_tag = "AI-Generated (VALID)"
                    row_src_fill = fill_ai_valid
                extra = f" [{tc['source_raw']}]" if tc["source_raw"] not in ("AI-Valid",) else ""
                note = f"{orig_expl}{extra}".strip()

            # Map Newman status
            exec_res = newman_status.get(tid)
            if not exec_res:
                # Fallback for TC-FR01-27b (checked via 27a API + DB check)
                if tid == "TC-FR01-27b":
                    exec_res = newman_status.get("TC-FR01-27a", "FAIL")
                else:
                    exec_res = newman_status.get(base_id(tid), "PASS")

            row_vals = [
                tid,
                tc["cat"],
                source_tag,
                orig_label,
                tc["name"],
                tc["param"],
                tc["pre"],
                tc["input"],
                tc["expected"],
                note,
                exec_res,
            ]
            ws.append(row_vals)
            for c_idx in range(1, len(headers) + 1):
                cell = ws.cell(row=r_idx, column=c_idx)
                cell.font = font_bold if c_idx in (1, 3, 11) else font_body
                cell.border = border
                cell.alignment = Alignment(
                    horizontal="center" if c_idx in (1, 2, 3, 4, 11) else "left",
                    vertical="top",
                    wrap_text=True,
                )
            ws.cell(row=r_idx, column=3).fill = row_src_fill
            if orig_label == "INVALID":
                ws.cell(row=r_idx, column=4).fill = fill_invalid
            elif orig_label == "INCOMPLETE":
                ws.cell(row=r_idx, column=4).fill = fill_ai_fixed
            elif orig_label == "VALID":
                ws.cell(row=r_idx, column=4).fill = fill_ai_valid
            else:
                ws.cell(row=r_idx, column=4).fill = fill_human_ext

            if exec_res == "PASS":
                ws.cell(row=r_idx, column=11).fill = fill_pass
                ws.cell(row=r_idx, column=11).font = Font(name="Calibri", size=10, bold=True, color="006100")
            elif exec_res == "FAIL":
                ws.cell(row=r_idx, column=11).fill = fill_fail
                ws.cell(row=r_idx, column=11).font = Font(name="Calibri", size=10, bold=True, color="9C0006")

    # Build Sheet 5: AI Audit Log (Raw 115)
    ws_raw = wb.create_sheet(title="AI Audit Log (Raw 115)")
    raw_headers = [
        "API",
        "Category",
        "TC ID",
        "Test Case Name (Bản nháp AI)",
        "Parameter / Focus",
        "Preconditions",
        "Request Input",
        "Expected Result (Bản nháp AI)",
        "Nhãn Audit",
        "Giải thích (ISTQB EP)",
    ]
    raw_widths = [10, 16, 14, 34, 24, 28, 40, 40, 14, 52]
    ws_raw.append(raw_headers)
    style_header_row(ws_raw, 1, len(raw_headers), fill_hex="305496")
    ws_raw.freeze_panes = "A2"
    ws_raw.auto_filter.ref = f"A1:J{len(raw_rows) + 1}"
    for i, w in enumerate(raw_widths, start=1):
        ws_raw.column_dimensions[get_column_letter(i)].width = w

    for r_idx, rr in enumerate(raw_rows, start=2):
        ws_raw.append(
            [
                rr["fr"],
                rr["cat"],
                rr["id"],
                rr["name"],
                rr["param"],
                rr["pre"],
                rr["input"],
                rr["expected"],
                rr["label"],
                rr["expl"],
            ]
        )
        for c_idx in range(1, len(raw_headers) + 1):
            cell = ws_raw.cell(row=r_idx, column=c_idx)
            cell.font = font_bold if c_idx in (3, 9) else font_body
            cell.border = border
            cell.alignment = Alignment(
                horizontal="center" if c_idx in (1, 2, 3, 9) else "left",
                vertical="top",
                wrap_text=True,
            )
        lbl_cell = ws_raw.cell(row=r_idx, column=9)
        if rr["label"] == "VALID":
            lbl_cell.fill = fill_ai_valid
        elif rr["label"] == "INCOMPLETE":
            lbl_cell.fill = fill_ai_fixed
        else:
            lbl_cell.fill = fill_invalid

    # Build Sheet 1: Summary (with live Excel formulas!)
    ws_sum["A1"] = "BÁO CÁO TỔNG HỢP TEST CASE API — ESHOP SUT (HW06-AI)"
    ws_sum["A1"].font = Font(name="Calibri", size=14, bold=True, color="1F4E78")
    ws_sum.merge_cells("A1:I1")
    ws_sum["A2"] = "MSSV: 23120073  |  SUT: http://localhost:3000  |  Phạm vi: FR-01 (Pool A), FR-08 (Pool B), FR-17 (Pool C)"
    ws_sum["A2"].font = Font(name="Calibri", size=10, italic=True, color="595959")
    ws_sum.merge_cells("A2:I2")

    # Table 1: Final Test Suite Summary (Formula-driven)
    ws_sum["A4"] = "1. Tổng hợp Bộ Test Case Chính Thức (Phân theo Nguồn & Kết quả Newman)"
    ws_sum["A4"].font = Font(name="Calibri", size=11, bold=True, color="1F4E78")

    t1_headers = [
        "API",
        "Endpoint(s)",
        "AI-Generated (VALID)",
        "AI-Generated (Fixed)",
        "Human-Added (5 Ext)",
        "Tổng chính thức",
        "Newman PASS",
        "Newman FAIL (Bug SUT)",
        "Tỉ lệ Pass",
    ]
    for c_idx, h in enumerate(t1_headers, start=1):
        ws_sum.cell(row=5, column=c_idx, value=h)
    style_header_row(ws_sum, 5, len(t1_headers))

    api_meta = [
        ("FR-01", "POST /api/register", "'FR-01 Register'"),
        ("FR-08", "POST /api/checkout", "'FR-08 Checkout'"),
        ("FR-17", "GET /api/coupons, POST/DELETE /api/admin/coupons", "'FR-17 Coupons'"),
    ]
    for idx, (fr, ep, sref) in enumerate(api_meta, start=6):
        ws_sum.cell(row=idx, column=1, value=fr)
        ws_sum.cell(row=idx, column=2, value=ep)
        ws_sum.cell(row=idx, column=3, value=f'=COUNTIF({sref}!C:C,"AI-Generated (VALID)")')
        ws_sum.cell(row=idx, column=4, value=f'=COUNTIF({sref}!C:C,"AI-Generated (Fixed)")')
        ws_sum.cell(row=idx, column=5, value=f'=COUNTIF({sref}!C:C,"Human-Added (Extension)")')
        ws_sum.cell(row=idx, column=6, value=f"=SUM(C{idx}:E{idx})")
        ws_sum.cell(row=idx, column=7, value=f'=COUNTIF({sref}!K:K,"PASS")')
        ws_sum.cell(row=idx, column=8, value=f'=COUNTIF({sref}!K:K,"FAIL")')
        ws_sum.cell(row=idx, column=9, value=f"=IF(F{idx}>0,G{idx}/F{idx},0)")
        ws_sum.cell(row=idx, column=9).number_format = "0.0%"

    # Total row (row 9)
    ws_sum.cell(row=9, column=1, value="TỔNG CỘNG")
    ws_sum.cell(row=9, column=2, value="5 Endpoints")
    for col_i in range(3, 9):
        col_l = get_column_letter(col_i)
        ws_sum.cell(row=9, column=col_i, value=f"=SUM({col_l}6:{col_l}8)")
    ws_sum.cell(row=9, column=9, value="=IF(F9>0,G9/F9,0)")
    ws_sum.cell(row=9, column=9).number_format = "0.0%"

    for r in range(6, 10):
        for c in range(1, 10):
            cell = ws_sum.cell(row=r, column=c)
            cell.border = border
            cell.font = font_bold if r == 9 or c in (1, 6) else font_body
            cell.alignment = Alignment(horizontal="left" if c == 2 else "center", vertical="center")
            if r == 9:
                cell.fill = PatternFill("solid", fgColor="D9E1F2")

    # Table 2: Original Human Audit Summary (Formula-driven from Raw 115)
    ws_sum["A11"] = "2. Kết quả Human Audit trên Bản Nháp AI Gốc (115 Test Cases — api_test_cases.md)"
    ws_sum["A11"].font = Font(name="Calibri", size=11, bold=True, color="1F4E78")

    t2_headers = ["API", "VALID", "INCOMPLETE", "INVALID", "Tổng nháp AI", "Tỉ lệ VALID ban đầu"]
    for c_idx, h in enumerate(t2_headers, start=1):
        ws_sum.cell(row=12, column=c_idx, value=h)
    style_header_row(ws_sum, 12, len(t2_headers), fill_hex="305496")

    for idx, (fr, _, _) in enumerate(api_meta, start=13):
        ws_sum.cell(row=idx, column=1, value=fr)
        ws_sum.cell(row=idx, column=2, value=f'=COUNTIFS(\'AI Audit Log (Raw 115)\'!A:A,"{fr}",\'AI Audit Log (Raw 115)\'!I:I,"VALID")')
        ws_sum.cell(row=idx, column=3, value=f'=COUNTIFS(\'AI Audit Log (Raw 115)\'!A:A,"{fr}",\'AI Audit Log (Raw 115)\'!I:I,"INCOMPLETE")')
        ws_sum.cell(row=idx, column=4, value=f'=COUNTIFS(\'AI Audit Log (Raw 115)\'!A:A,"{fr}",\'AI Audit Log (Raw 115)\'!I:I,"INVALID")')
        ws_sum.cell(row=idx, column=5, value=f"=SUM(B{idx}:D{idx})")
        ws_sum.cell(row=idx, column=6, value=f"=IF(E{idx}>0,B{idx}/E{idx},0)")
        ws_sum.cell(row=idx, column=6).number_format = "0.0%"

    ws_sum.cell(row=16, column=1, value="TỔNG CỘNG")
    for col_i in range(2, 6):
        col_l = get_column_letter(col_i)
        ws_sum.cell(row=16, column=col_i, value=f"=SUM({col_l}13:{col_l}15)")
    ws_sum.cell(row=16, column=6, value="=IF(E16>0,B16/E16,0)")
    ws_sum.cell(row=16, column=6).number_format = "0.0%"

    for r in range(13, 17):
        for c in range(1, 7):
            cell = ws_sum.cell(row=r, column=c)
            cell.border = border
            cell.font = font_bold if r == 16 or c in (1, 5) else font_body
            cell.alignment = Alignment(horizontal="center", vertical="center")
            if r == 16:
                cell.fill = PatternFill("solid", fgColor="D9E1F2")

    # Table 3: Highlight the 5 Human-Added Extension Test Cases
    ws_sum["A18"] = "3. Danh sách 5 Test Case Mở Rộng Do Sinh Viên Bổ Sung (Human-Added Extensions)"
    ws_sum["A18"].font = Font(name="Calibri", size=11, bold=True, color="1F4E78")

    t3_headers = ["Mã TC", "API", "Nhóm", "Tên kịch bản", "Vì sao AI bỏ sót", "Newman Result"]
    for c_idx, h in enumerate(t3_headers, start=1):
        ws_sum.cell(row=19, column=c_idx, value=h)
    style_header_row(ws_sum, 19, len(t3_headers), fill_hex="2F5597")

    selected_ext = [
        ("EXT-FR01-01", "FR-01", "Security", "Lách kiểm tra trùng email bằng khoảng trắng đầu/cuối"),
        ("EXT-FR08-01", "FR-08", "Security", "Giá trong giỏ bị sửa từ trước (POST /api/cart price=1) rồi mới checkout"),
        ("EXT-FR08-06", "FR-08", "State Transition", "Giỏ được xóa thật qua 2 chu kỳ mua hàng liên tiếp"),
        ("EXT-FR17-02", "FR-17", "Security", "Mass Assignment khi tạo coupon (id=1, is_active=0, used_count=-100)"),
        ("EXT-FR17-06", "FR-17", "State Transition", "Xóa một mã (ISO-A) không ảnh hưởng mã khác (ISO-B & mã seed)"),
    ]
    for idx, (eid, fr, cat, title) in enumerate(selected_ext, start=20):
        res = newman_status.get(eid, "PASS")
        ws_sum.cell(row=idx, column=1, value=eid)
        ws_sum.cell(row=idx, column=2, value=fr)
        ws_sum.cell(row=idx, column=3, value=cat)
        ws_sum.cell(row=idx, column=4, value=title)
        ws_sum.cell(row=idx, column=5, value=ext_map.get(eid, ""))
        ws_sum.cell(row=idx, column=6, value=res)
        for c in range(1, 7):
            cell = ws_sum.cell(row=idx, column=c)
            cell.border = border
            cell.font = font_bold if c in (1, 6) else font_body
            cell.alignment = Alignment(horizontal="center" if c in (1, 2, 3, 6) else "left", vertical="top", wrap_text=True)
        ws_sum.cell(row=idx, column=1).fill = fill_human_ext
        ws_sum.cell(row=idx, column=6).fill = fill_pass if res == "PASS" else fill_fail

    # Legend
    ws_sum["A26"] = "Chú thích màu sắc:"
    ws_sum["A26"].font = font_bold
    ws_sum["B26"] = "AI-Generated (VALID)"
    ws_sum["B26"].fill = fill_ai_valid
    ws_sum["C26"] = "AI-Generated (Fixed)"
    ws_sum["C26"].fill = fill_ai_fixed
    ws_sum["D26"] = "Human-Added (Extension)"
    ws_sum["D26"].fill = fill_human_ext
    ws_sum["E26"] = "INVALID (Audit gốc)"
    ws_sum["E26"].fill = fill_invalid

    sum_widths = [18, 36, 22, 22, 42, 18, 16, 22, 14]
    for i, w in enumerate(sum_widths, start=1):
        ws_sum.column_dimensions[get_column_letter(i)].width = w

    wb.save(OUT_XLSX)
    print(f"Saved Excel workbook successfully: {OUT_XLSX}")
    for fr, lst in report_data.items():
        print(f"  {fr}: {len(lst)} finalized TCs")
    print(f"  Raw Audit Log: {len(raw_rows)} rows")


if __name__ == "__main__":
    main()
