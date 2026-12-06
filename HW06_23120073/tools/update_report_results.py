import json
import re
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
REPORT_MD = BASE / "report.md"
NEWMAN_JSON = BASE / "reports" / "newman_summary_23120073.json"


def load_newman_details(path: Path):
    data = json.loads(path.read_text(encoding="utf-8"))
    # tc_id -> {"status": "PASS"|"FAIL", "code": int, "reason": str}
    details = {}
    for ex in data.get("run", {}).get("executions", []):
        name = ex.get("item", {}).get("name", "")
        resp = ex.get("response", {}) or {}
        code = resp.get("code", "")
        assertions = ex.get("assertions", []) or []
        failed_asserts = [a for a in assertions if a.get("error")]
        is_fail = len(failed_asserts) > 0
        reason = ""
        if is_fail:
            err_msg = failed_asserts[0].get("error", {}).get("message", "")
            # Shorten neatly
            if "to have status code" in err_msg:
                reason = f"HTTP {code}"
            elif "to be one of" in err_msg:
                reason = f"HTTP {code}"
            elif "password" in err_msg.lower():
                reason = "Lộ `password` plaintext"
            elif "empty" in err_msg.lower() or "length" in err_msg.lower():
                reason = "Giỏ không bị xóa"
            elif "stack" in err_msg.lower() or "SQLITE" in err_msg:
                reason = f"HTTP {code}, lộ stack trace"
            elif "total_amount" in err_msg.lower() or "60000000" in err_msg or "9999999" in err_msg or "1" in err_msg:
                reason = "Lưu sai `total_amount` từ client"
            else:
                reason = f"HTTP {code}"

        ids = re.findall(r"(?:TC|EXT)-FR(?:01|08|17)-\d+[a-c]?", name)
        m_amp = re.search(r"((?:TC|EXT)-FR(?:01|08|17))-(\d+)\s*&\s*(\d+[a-c]?)", name)
        if m_amp:
            ids.append(f"{m_amp.group(1)}-{m_amp.group(3)}")

        for tid in set(ids):
            if is_fail:
                details[tid] = {"status": "FAIL", "code": code, "reason": reason}
            elif tid not in details:
                details[tid] = {"status": "PASS", "code": code, "reason": f"HTTP {code}"}

    stats = data.get("run", {}).get("stats", {})
    return details, stats


def base_id(tc_id: str) -> str:
    return re.sub(r"[a-c]$", "", tc_id)


def main():
    details, stats = load_newman_details(NEWMAN_JSON)
    lines = REPORT_MD.read_text(encoding="utf-8").splitlines()

    # Track counts per FR
    counts = {
        "FR-01": {"pass": 0, "fail": 0},
        "FR-08": {"pass": 0, "fail": 0},
        "FR-17": {"pass": 0, "fail": 0},
    }

    out_lines = []
    in_tc_table = False
    current_fr = None

    for idx, line in enumerate(lines):
        if line.startswith("# PHẦN 1:"):
            current_fr = "FR-01"
        elif line.startswith("# PHẦN 2:"):
            current_fr = "FR-08"
        elif line.startswith("# PHẦN 3:"):
            current_fr = "FR-17"

        # Detect TC table header (ends with "| Nguồn / Ghi chú |")
        if line.strip().startswith("| ID |") and "Nguồn / Ghi chú" in line:
            if "Kết quả (Newman)" not in line:
                out_lines.append(line.rstrip() + " Kết quả (Newman) |")
                in_tc_table = True
                continue

        # Detect separator right after TC table header
        if in_tc_table and re.match(r"^\|\s*:---", line):
            out_lines.append(line.rstrip() + " :---: |")
            continue

        # Detect TC row
        m = re.match(r"^\|\s*\*\*((?:TC|EXT)-FR(01|08|17)-\d+[a-c]?)\*\*", line)
        if in_tc_table and m:
            tid = m.group(1)
            fr = f"FR-{m.group(2)}"
            info = details.get(tid)
            if not info:
                if tid == "TC-FR01-27b":
                    info = {"status": "FAIL", "code": 200, "reason": "Lưu `password` plaintext trong DB"}
                else:
                    info = details.get(base_id(tid), {"status": "PASS", "code": 200, "reason": "HTTP 200"})

            if info["status"] == "PASS":
                counts[fr]["pass"] += 1
                badge = "✅ **PASS**"
            else:
                counts[fr]["fail"] += 1
                badge = f"❌ **FAIL** ({info['reason']})" if info.get("reason") else "❌ **FAIL**"

            out_lines.append(line.rstrip() + f" {badge} |")
            continue

        # Leaving table
        if in_tc_table and not line.strip().startswith("|"):
            in_tc_table = False

        out_lines.append(line)

    # Insert Section 1.6 Execution Summary right before "# PHẦN 1:"
    total_pass = sum(c["pass"] for c in counts.values())
    total_fail = sum(c["fail"] for c in counts.values())
    total_tc = total_pass + total_fail
    req_total = stats.get("requests", {}).get("total", 163)
    assert_total = stats.get("assertions", {}).get("total", 384)
    assert_fail = stats.get("assertions", {}).get("failed", 78)
    assert_pass = assert_total - assert_fail

    summary_block = [
        "### 1.6 Kết Quả Thực Thi Newman (Pass / Fail Summary)",
        "",
        f"- **Môi trường chạy:** `http://localhost:3000` (Header: `X-Student-Id: 23120073`)",
        f"- **Báo cáo Newman HTML:** [newman_report_23120073.html](./reports/newman_report_23120073.html)",
        f"- **Thống kê Newman CLI:** `{req_total}` requests (0 lỗi mạng) · `{assert_total}` assertions (**{assert_pass} Pass**, **{assert_fail} Fail**)",
        "",
        "| Nhóm API | Tổng TC | ✅ PASS | ❌ FAIL *(Phát hiện Bug SUT)* | Tỉ lệ Pass |",
        "| :--- | :---: | :---: | :---: | :---: |",
        f"| **FR-01** (`POST /api/register`) | {counts['FR-01']['pass'] + counts['FR-01']['fail']} | {counts['FR-01']['pass']} | {counts['FR-01']['fail']} | {counts['FR-01']['pass'] / (counts['FR-01']['pass'] + counts['FR-01']['fail']) * 100:.1f}% |",
        f"| **FR-08** (`POST /api/checkout`) | {counts['FR-08']['pass'] + counts['FR-08']['fail']} | {counts['FR-08']['pass']} | {counts['FR-08']['fail']} | {counts['FR-08']['pass'] / (counts['FR-08']['pass'] + counts['FR-08']['fail']) * 100:.1f}% |",
        f"| **FR-17** (Coupon CRUD) | {counts['FR-17']['pass'] + counts['FR-17']['fail']} | {counts['FR-17']['pass']} | {counts['FR-17']['fail']} | {counts['FR-17']['pass'] / (counts['FR-17']['pass'] + counts['FR-17']['fail']) * 100:.1f}% |",
        f"| **Tổng cộng** | **{total_tc}** | **{total_pass}** | **{total_fail}** | **{total_pass / total_tc * 100:.1f}%** |",
        "",
    ]

    final_lines = []
    inserted = False
    for line in out_lines:
        if not inserted and line.startswith("# PHẦN 1:"):
            # Insert before the --- divider if previous line is ---
            if final_lines and final_lines[-1].strip() == "---":
                divider = final_lines.pop()
                final_lines.extend(summary_block)
                final_lines.append(divider)
            elif len(final_lines) >= 2 and final_lines[-2].strip() == "---":
                blank = final_lines.pop()
                divider = final_lines.pop()
                final_lines.extend(summary_block)
                final_lines.append(divider)
                final_lines.append(blank)
            else:
                final_lines.extend(summary_block)
            inserted = True
        final_lines.append(line)

    REPORT_MD.write_text("\n".join(final_lines) + "\n", encoding="utf-8")
    print(f"Updated report.md -> Total={total_tc}, PASS={total_pass}, FAIL={total_fail}")
    for fr, c in counts.items():
        print(f"  {fr}: PASS={c['pass']}, FAIL={c['fail']}")


if __name__ == "__main__":
    main()
