# HW06-AI — API Testing Submission (23120073)

- **Sinh viên (Student ID):** `23120073`
- **Hệ thống kiểm thử (SUT):** EShop (`http://localhost:3000`)
- **Public GitHub Repository:** https://github.com/phuocnguyennam/hw05
- **GitHub Issues (12 Bugs):** https://github.com/phuocnguyennam/hw05/issues
- **GitHub Actions CI/CD:** https://github.com/phuocnguyennam/hw05/actions

---

## 1. Self-Assessment Table (Mục 15 — Assessment Template)

| No. | Criteria | Grade | Self-Assessed Grade | Ghi chú tự đánh giá |
| :---: | :--- | :---: | :---: | :--- |
| **1** | API 1 — FR-01 (`POST /api/register`): full pipeline (generate + audit + extend + execute + bugs) | 30 | **28** | 43 TC chính thức (≥ 35), audit 38 TC gốc + 1 Human Ext (`EXT-FR01-01`), chạy Newman/Postman + CI/CD, phát hiện & báo cáo 4 bugs (`#1`–`#4`). |
| **2** | API 2 — FR-08 (`POST /api/checkout`): full pipeline (same criteria) | 30 | **28** | 43 TC chính thức (≥ 35), audit 38 TC gốc + 2 Human Ext (`EXT-FR08-01`, `EXT-FR08-06`), chạy Newman/Postman + CI/CD, phát hiện & báo cáo 4 bugs (`#5`–`#8`). |
| **3** | API 3 — FR-17 (Coupon CRUD): full pipeline (same criteria) | 30 | **28** | 50 TC chính thức (≥ 35), audit 39 TC gốc + 2 Human Ext (`EXT-FR17-02`, `EXT-FR17-06`), chạy Newman/Postman + CI/CD, phát hiện & báo cáo 4 bugs (`#9`–`#12`). |
| **4** | Agent Skills (AI-driven test generator: self-drawn diagram + pseudocode) | 10 | **6** | Hoàn thiện sơ đồ tự vẽ (`AItest_generator.png`) + Pseudocode (`.md` & `.py`); chưa quay video YouTube demo (mục khuyến khích). |
| | **Total** | **100** | **90** | **Tên file nộp dự kiến:** `23120073_HW06_AI_API_090.zip` |

---

## 2. Test Summary Report (Mục 14)

### 2.1 Thống kê tổng quan

| Chỉ số | Giá trị |
| :--- | :---: |
| **Số lượng API kiểm thử (Number of APIs)** | **3** (`FR-01` Pool A, `FR-08` Pool B, `FR-17` Pool C — tổng 5 endpoints) |
| **Test cases AI sinh ban đầu (Generated)** | **115** (Audit: `74 VALID`, `36 INCOMPLETE`, `5 INVALID` → Sau sửa & tách: **131**) |
| **Test cases sinh viên bổ sung (Added — Human Extension)** | **5** (`EXT-FR01-01`, `EXT-FR08-01`, `EXT-FR08-06`, `EXT-FR17-02`, `EXT-FR17-06`) |
| **Tổng test cases thực thi (Executed)** | **136** test cases (`163` Newman requests, `384` assertions) |
| **Passed** | **59** test cases (`43.4%`) / `306` assertions |
| **Failed** | **77** test cases (`56.6%`) / `78` assertions |
| **Số lượng Bug phát hiện (Number of Bugs)** | **12** root-cause bugs (`BUG-01`–`BUG-12`, gồm **3 bug AI bỏ sót**), đã tạo đủ 12 GitHub Issues (`#1`–`#12`) kèm 20 ảnh minh chứng |

### 2.2 Chi tiết theo từng API

| API | Pool | Endpoints | AI Draft | Refactored | Human Ext | Tổng Executed | ✅ Passed | ❌ Failed | Bugs (GitHub Issues) |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **FR-01** | A | `POST /api/register` | 38 | 42 | 1 | **43** | 16 | 27 | 4 (`#1`–`#4`) |
| **FR-08** | B | `POST /api/checkout` | 38 | 41 | 2 | **43** | 22 | 21 | 4 (`#5`–`#8`) |
| **FR-17** | C | `GET /api/coupons`, `POST/DELETE /api/admin/coupons` | 39 | 48 | 2 | **50** | 21 | 29 | 4 (`#9`–`#12`) |
| **Tổng** | **3** | **5 Endpoints** | **115** | **131** | **5** | **136** | **59** | **77** | **12 (`#1`–`#12`)** |

---

## 3. Danh Mục Hồ Sơ Nộp Bài (`HW06_23120073/`)

| Hạng mục (Mục 14) | File trong thư mục |
| :--- | :--- |
| **Main Report (Markdown)** | [report.md](./report.md) *(kèm bản gốc Audit [api_test_cases.md](./api_test_cases.md) & [api_test_cases_extension.md](./api_test_cases_extension.md))* |
| **Excel Test Cases & Summary** | [HW06_23120073_API_TestCases.xlsx](./HW06_23120073_API_TestCases.xlsx) |
| **Postman Collections & Environment** | [eshop_api_tests_23120073.postman_collection.json](./postman/eshop_api_tests_23120073.postman_collection.json), [eshop_ci_regression_23120073.postman_collection.json](./postman/eshop_ci_regression_23120073.postman_collection.json), [eshop_fr01_datadriven.postman_collection.json](./postman/eshop_fr01_datadriven.postman_collection.json), [eshop_local.postman_environment.json](./postman/eshop_local.postman_environment.json), [fr01_password_bva_data.csv](./postman/fr01_password_bva_data.csv) |
| **Newman HTML Reports** | [newman_report_23120073.html](./reports/newman_report_23120073.html), [newman_datadriven_23120073.html](./reports/newman_datadriven_23120073.html), [ci_regression_report.html](./reports/ci_regression_report.html) |
| **CI/CD Report & Workflow** | [cicd_report.md](./cicd_report.md) & [`.github/workflows/api-tests.yml`](../.github/workflows/api-tests.yml) |
| **Bug Report & GitHub Issues** | [bug_report.md](./bug_report.md) *(12 bugs + 20 ảnh minh chứng trong `./Screenshots/Bug_*.png`)* |
| **AI Test-Generator Diagram & Pseudocode** | [AItest_generator.png](./Screenshots/AItest_generator.png), [ai_test_generator_design.md](./ai_test_generator_design.md), [ai_test_generator_pseudocode.py](./ai_test_generator_pseudocode.py) |
| **AI Critique & AI Audit Report** | [AI_Critique_and_AI_Audit_report.md](./AI_Critique_and_AI_Audit_report.md) |
| **Git Commit Log** | [git_commit_log.txt](./git_commit_log.txt) |
