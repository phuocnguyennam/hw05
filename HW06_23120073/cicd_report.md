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

- **Commit SHA / Link:** [`804fba8`](https://github.com/phuocnguyennam/hw05/commit/804fba8)
- **GitHub Actions Run Link:** [Run #1 — `47624340558`](https://github.com/phuocnguyennam/hw05/actions/runs/47624340558)
- **Mô tả thay đổi:** Thêm bộ kiểm thử API `HW06_23120073/` và cấu hình GitHub Actions `.github/workflows/api-tests.yml` trên SUT nguyên bản.
- **Kết quả:** Job `ci-regression-gate` **✅ PASS 100%** (22/22 requests, 60/60 assertions, tổng thời gian `49s`, xuất `2` artifacts).
- **Ảnh chụp màn hình:**

![CI Run 1 - All Passing](./Screenshots/ci_run1_pass.png)

---

### 2.2 Run #2 — One Test Case Failing (❌ FAIL)

- **Commit SHA / Link:** [`d30fe8e`](https://github.com/phuocnguyennam/hw05/commit/d30fe8e)
- **GitHub Actions Run Link:** [Run #2 — `47624667608`](https://github.com/phuocnguyennam/hw05/actions/runs/47624667608)
- **Mô tả thay đổi gây lỗi có kiểm soát:** Tại `backend/server.js` (endpoint `POST /api/register`), thay đổi chuỗi phản hồi `"User registered successfully"` thành `"User created"` — vi phạm hợp đồng schema của `api_specification.md` §1.1.
- **Kết quả:** Job `ci-regression-gate` **❌ FAIL đúng 1 test case** (`TC-FR01-35: Exact register response schema (200 OK)` — assertion mong đợi `"User registered successfully"` nhưng nhận `"User created"`), `exit code 1`. Pipeline tự động chặn build và vẫn upload artifact `ci_regression_report.html`.
- **Ảnh chụp màn hình:**

![CI Run 2 - One Failing](./Screenshots/ci_run2_fail.png)

---

### 2.3 Khôi phục nhánh `main` (Revert)

- **Commit Revert Link:** [`5b20e7d`](https://github.com/phuocnguyennam/hw05/commit/5b20e7d) (`Revert "test(ci): introduce schema regression on POST /api/register to verify CI gate"`)
- **Kết quả:** Sau khi khôi phục `"User registered successfully"`, nhánh `main` trở về trạng thái sạch và pipeline **✅ PASS 100%**.
