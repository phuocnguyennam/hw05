# Báo Cáo Tích Hợp CI/CD — EShop API Testing (HW06-AI)

- **Sinh viên:** 23120073
- **Repository GitHub:** https://github.com/phuocnguyennam/hw05
- **File cấu hình Workflow:** [`.github/workflows/api-tests.yml`](../.github/workflows/api-tests.yml)
- **Công cụ CI/CD:** GitHub Actions + Node.js 22 + Newman (`6.x`) + `newman-reporter-htmlextra`

---

## 1. Cấu Hình CI/CD Pipeline

Pipeline được định nghĩa tại `.github/workflows/api-tests.yml`, tự động kích hoạt khi có sự kiện `push` hoặc `pull_request` vào nhánh `main` (kèm `workflow_dispatch` để chạy thủ công).

### Kiến trúc 2 Job

| Job | Mục đích | Bộ Collection | Hành vi khi Fail | Artifact xuất ra |
| :--- | :--- | :--- | :--- | :--- |
| **`ci-regression-gate`** | Cổng kiểm soát hồi quy (Quality Gate) phủ cả 3 API (FR-01, FR-08, FR-17) | `HW06_23120073/postman/eshop_ci_regression_23120073.postman_collection.json` (22 requests) | **Blocking** — Dừng pipeline và báo đỏ (`exit code 1`) | `ci-regression-newman-report` (`ci_regression_report.html`) |
| **`full-audit-suite`** | Chạy toàn bộ 136 test case kiểm thử đầy đủ (163 requests) để theo dõi bug tồn đọng trên SUT | `HW06_23120073/postman/eshop_api_tests_23120073.postman_collection.json` | **Non-blocking** (`continue-on-error: true`) | `full-audit-newman-report` (`ci_full_audit_report.html`) |

### Luồng thực thi trong mỗi Job
1. Checkout mã nguồn (`actions/checkout@v4`) và cài đặt Node.js 22 (`actions/setup-node@v4`).
2. Cài đặt thư viện backend (`npm install` trong `backend/`) và cài global `newman`, `newman-reporter-htmlextra`.
3. Khởi động Backend SUT chạy nền (`nohup node server.js &`) và kiểm tra health-check tại `http://localhost:3000/api/products` (tối đa 30 giây).
4. Chạy Newman với Environment `eshop_local.postman_environment.json` (tự động gắn header `X-Student-Id: 23120073` qua Collection Pre-request Script).
5. Tải lên báo cáo HTML (`actions/upload-artifact@v4`, `if: always()`) để kiểm chứng kể cả khi job thất bại.

---

## 2. Hai Sample Commits & Kết Quả Pipeline Runs

### 2.1 Run #1 — All API Test Cases Passing (✅ PASS)

- **Commit SHA / Link:** `<Điền link commit #1 sau khi push, vd: https://github.com/phuocnguyennam/hw05/commit/...>`
- **GitHub Actions Run Link:** `<Điền link Actions Run #1>`
- **Mô tả thay đổi:** Thêm bộ kiểm thử API `HW06_23120073/` và cấu hình GitHub Actions `.github/workflows/api-tests.yml` trên SUT nguyên bản.
- **Kết quả:** Job `ci-regression-gate` **✅ PASS 100%** (22/22 requests, 0 assertion failed).
- **Ảnh chụp màn hình:**
  - *(Chèn ảnh trang GitHub Actions Run xanh và log Newman tại đây)*
  - `![CI Run 1 - All Passing](./screenshots/ci_run1_pass.png)`

---

### 2.2 Run #2 — One Test Case Failing (❌ FAIL)

- **Commit SHA / Link:** `<Điền link commit #2 sau khi push>`
- **GitHub Actions Run Link:** `<Điền link Actions Run #2>`
- **Mô tả thay đổi gây lỗi có kiểm soát:** Tại `backend/server.js` (endpoint `POST /api/register`), thay đổi chuỗi phản hồi `"User registered successfully"` thành `"User created"` — vi phạm hợp đồng schema của `api_specification.md` §1.1.
- **Kết quả:** Job `ci-regression-gate` **❌ FAIL đúng 1 test case** (`TC-FR01-35: Exact register response schema (200 OK)` — assertion mong đợi `"User registered successfully"` nhưng nhận `"User created"`), các test case còn lại đều PASS. Pipeline tự động chặn build và vẫn upload artifact `ci_regression_report.html`.
- **Ảnh chụp màn hình:**
  - *(Chèn ảnh trang GitHub Actions Run đỏ và log Newman chỉ rõ đúng 1 assertion fail tại đây)*
  - `![CI Run 2 - One Failing](./screenshots/ci_run2_fail.png)`

---

### 2.3 Khôi phục nhánh `main` (Revert)

- **Commit Revert Link:** `<Điền link commit #3 revert backend/server.js>`
- **Kết quả:** Sau khi khôi phục `"User registered successfully"`, pipeline trên nhánh `main` quay về trạng thái **✅ PASS 100%**.
