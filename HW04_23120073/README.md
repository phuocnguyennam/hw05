# HW04 – Automation Testing (MSSV: 23120073)

- **Hệ thống kiểm thử (SUT):** EShop (`https://github.com/ttbhanh/eshop-sut`)
- **Public GitHub Repository:** `https://github.com/phuocnguyennam/hw05` (thư mục `HW04_23120073/`)
- **Demo Video (Unlisted YouTube, ≥ 5 phút):** https://youtu.be/7SmcOi3BVX0
- **Agent Skill Demo Video (Unlisted YouTube):** *(cập nhật link YouTube sau khi quay)*

---

## 1. Bảng Tự Đánh Giá (Self-Assessment Table)

| No. | Criteria | Grade | Self-Assessed Grade |
| :---: | :--- | :---: | :---: |
| 1 | Task 1 - Feature A (FR-02: Đăng nhập & Khóa tài khoản) | 25 | *(cập nhật sau review)* |
| 1 | Task 1 - Feature B (FR-08: Thanh toán / Checkout) | 25 | *(cập nhật sau review)* |
| 1 | Task 1 - Feature C (FR-14: Quản lý Danh mục) | 25 | *(cập nhật sau review)* |
| 2 | Task 2 — Demo video | 15 | *(cập nhật sau khi quay)* |
| 3 | Agent Skills | 10 | *(cập nhật sau khi quay)* |
| | **Total** | **100** | *(cập nhật)* |

---

## 2. Test Summary Report

| Chỉ số | Giá trị | Ghi chú |
|---| :---: |---|
| **Số tính năng (Number of features)** | **3** | FR-02 (Pool A), FR-08 (Pool B), FR-14 (Pool C) |
| **Số test case tự động hóa (Automated)** | **40** | FR-02: 14 · FR-08: 13 · FR-14: 13 |
| **Số lượt chạy trình duyệt (Browser runs)** | **9** | 3 features × 3 browsers (Chrome, Edge, Firefox) |
| **Tổng lượt thực thi TC (Executed)** | **120** | 40 TC × 3 trình duyệt (100% thực thi end-to-end) |
| **Tổng lượt đạt (Passed)** | **66** | FR-02: 21 (7×3) · FR-08: 21 (7×3) · FR-14: 24 (8×3) |
| **Tổng lượt lỗi (Failed)** | **54** | FR-02: 21 (7×3) · FR-08: 18 (6×3) · FR-14: 15 (5×3) — 100% do lỗi thật của SUT |
| **Số bug phát hiện (Number of bugs)** | **13** | 2 Critical, 5 High, 1 Medium, 5 Low (xem [bug_report.md](bug_report.md)) |
| **Demo Video Link** | https://youtu.be/7SmcOi3BVX0 | Unlisted YouTube (≥ 5 phút, tiếng Việt, có `whoami`/`hostname`) |

---

## 3. Hướng dẫn chạy lại bộ kiểm thử

```powershell
# 1. Khởi động Backend (:3000), Frontend Web (:5173), Web Admin (:5174)
# 2. Cài đặt phụ thuộc
cd HW04_23120073
npm install

# 3. Chạy đủ 9 lượt (3 features × 3 browsers) và xuất 9 HTML reports
powershell -ExecutionPolicy Bypass -File scripts/run_all.ps1 -StudentId 23120073
```

## 4. Danh mục tài liệu trong thư mục

- [Report.md](Report.md) — Báo cáo chính (phân vùng, 40 TC, kết quả 9 runs, Gap Analysis)
- [AI_Critique_and_AI_Audit_Report.md](AI_Critique_and_AI_Audit_Report.md) — AI Critique (200–300 từ) & AI Audit Report đầy đủ
- [bug_report.md](bug_report.md) — Báo cáo 13 bug chi tiết (kèm mẫu tạo GitHub Issues)
- [git_commit_log.txt](git_commit_log.txt) — Nhật ký Git commit (≥ 8 commit thay đổi `.spec.ts`)
- [skill/eshop-playwright-automation/SKILL.md](skill/eshop-playwright-automation/SKILL.md) — Agent Skill tái sử dụng
- `reports/` — 9 thư mục HTML report (mỗi report hiển thị `Run by: 23120073` + ISO timestamp)
