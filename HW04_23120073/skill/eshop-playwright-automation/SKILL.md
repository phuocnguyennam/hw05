---
name: eshop-playwright-automation
description: Quy trình tự động hóa kiểm thử web (Playwright TypeScript, data-driven, đa trình duyệt, báo cáo HTML có metadata Run by + ISO timestamp và nhật ký AI Audit) cho hệ thống EShop SUT hoặc các ứng dụng web tương tự. Kích hoạt khi cần thiết kế test case phân vùng tương đương từ đặc tả và sinh/review/chạy bộ test Playwright hoàn chỉnh cho một tính năng (FR) mới.
---

# EShop Playwright Automation Skill

Skill này chuẩn hóa toàn bộ quy trình kiểm thử tự động theo chiến lược **AI-First + Human Review**, đảm bảo không sinh kịch bản ngoài đặc tả, tách biệt dữ liệu kiểm thử, chạy đa trình duyệt và ghi nhận đầy đủ bằng chứng thực thi.

## 1. Đầu vào bắt buộc

Trước khi bắt đầu, thu thập đủ 4 đầu vào sau:
1. **Mã tính năng (FR-xx)** và đoạn mô tả chính xác trong đặc tả (`README.md` / SRS).
2. **Mã nguồn giao diện & API liên quan** (component React/HTML và route backend) để xác định locator và phân biệt lỗi script với lỗi thật của SUT.
3. **Thông tin định danh người chạy**: `STUDENT_ID` (ví dụ `23120073`), danh sách 3 trình duyệt (`chrome`, `msedge`, `firefox` hoặc `chromium`, `firefox`, `webkit`).
4. **Ranh giới phạm vi**: các yêu cầu phụ (GUI/Security) có áp dụng hay không, và những FR lân cận **không** được kéo vào để tránh chồng chéo.

## 2. Quy trình 6 bước (Step-by-step, không dùng 1 prompt chung)

### Bước 1 — Phân tích đặc tả & Phân vùng tương đương (Anti-Hallucination)
- Chỉ trích xuất các biến đầu vào, điều kiện và hành vi **có mô tả trong đặc tả**.
- Liệt kê phân vùng hợp lệ `(V)` và không hợp lệ `(I)`, chọn tối thiểu **12 test case** (kết hợp positive, negative, edge/security/GUI trong phạm vi).
- Mỗi test case phải ghi rõ **căn cứ** (số dòng / mục trong đặc tả).
- Mọi hành vi **không có trong đặc tả** phải đưa vào bảng *"Hành vi ngoài đặc tả — không tạo TC"*, tuyệt đối không tự bịa oracle.

### Bước 2 — Khảo sát DOM & Thiết kế Page Object (`pages/<Feature>Page.ts`)
- Đọc mã nguồn component thực tế trước khi viết locator.
- Thứ tự ưu tiên locator: `getByRole` > `getByLabel` > `getByPlaceholder` > `getByText` > CSS có ngữ nghĩa (tránh class Tailwind như `.bg-blue-600`, tránh XPath tuyệt đối).
- Mọi thao tác gọi API phải chờ bằng `page.waitForResponse(...)` thay vì `waitForTimeout` cứng (trừ khi đặc tả yêu cầu chờ thời gian thực như khóa tài khoản 30 giây).

### Bước 3 — Tách dữ liệu Data-Driven (`data/<feature>.json` hoặc `.csv`)
- Không hardcode mảng/object dữ liệu trong file `.spec.ts`.
- Mỗi bản ghi dữ liệu gồm: `id`, `title`, `partition`, `type`, đầu vào và `expected`.
- Nếu test thay đổi trạng thái dùng chung (đăng ký, khóa tài khoản, thêm danh mục), dùng chuỗi định danh theo `browserName + Date.now()` để tránh đụng độ giữa các trình duyệt.

### Bước 4 — Sinh Spec & Đa dạng hóa Assertion (`tests/<feature>.spec.ts`)
- Dùng vòng lặp đọc từ `data/<feature>.json`.
- Sử dụng tối thiểu **3 mẫu assertion khác nhau** trong mỗi spec, chọn từ:
  - Điều hướng: `expect(page).toHaveURL(...)`
  - Hiển thị / nội dung: `toBeVisible()`, `toHaveText()`, `toContainText()`
  - Số lượng / thuộc tính: `toHaveCount()`, `toHaveAttribute()`, `toHaveJSProperty()`
  - Giá trị / trạng thái ô nhập: `toHaveValue()`, `isEditable()`
  - Mạng & API: `expect(response.status())`, kiểm tra header `Authorization`, đối chiếu CSDL qua API
  - Giao diện: `boundingBox()`, `getComputedStyle()`
- Bắt buộc dọn dữ liệu tạo ra trong `test.afterEach(...)` để giữ sạch SUT.

### Bước 5 — Human Review & Sửa lỗi (Bắt buộc)
Chạy thử trên 1 trình duyệt trước, sau đó kiểm tra theo checklist:
- [ ] **Phạm vi**: có TC nào vô tình thuộc FR khác không?
- [ ] **Selector**: có locator nào phụ thuộc cấu trúc DOM/CSS dễ vỡ hoặc ngôn ngữ sai trên SUT không?
- [ ] **Locale / Cross-browser**: format số/tiền tệ (`toLocaleString()`), hộp thoại `alert()`, thứ tự sự kiện có nhất quán giữa Chrome, Edge, Firefox không?
- [ ] **Phân loại fail**: phân biệt rõ **lỗi script** (sửa script + commit riêng) và **lỗi thật của SUT** (giữ nguyên assertion theo đặc tả, chụp screenshot, tạo GitHub Issue + ghi `bug_report.md`).
- Ghi lại mọi lỗi AI gặp phải, nguyên nhân và cách sửa vào bảng **Gap Analysis**.

### Bước 6 — Chạy đa trình duyệt, Xuất HTML Report & AI Audit Log
- Cấu hình `playwright.config.ts` với `workers: 1` (nếu dùng chung DB SQLite), 3 project trình duyệt, và reporter HTML gắn:
  ```ts
  title: `Run by: ${STUDENT_ID} | ${RUN_TS}`
  ```
  kèm `metadata: { 'Run by': STUDENT_ID, 'Run at (ISO 8601)': RUN_TS }` và annotation `Run by` trên mỗi test.
- Chạy qua script `scripts/run_all.ps1` để tạo thư mục HTML report riêng cho từng cặp `(feature, browser)`.
- Cập nhật **AI Audit Report** sau mỗi phiên: tên công cụ AI, ngày giờ, prompt, tóm tắt output, và những điểm đã chỉnh sửa.

## 3. Template chạy nhanh cho 1 feature mới (ví dụ FR-01)

```powershell
# 1. Kiểm tra type
npx tsc --noEmit

# 2. Chạy thử trên Chrome để review
npx playwright test tests/<feature>.spec.ts --project=chrome --reporter=list

# 3. Chạy đủ 3 trình duyệt với report riêng
foreach ($b in @("chrome", "msedge", "firefox")) {
  $ts = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssK")
  $dir = "reports/<feature>_${b}_$((Get-Date).ToString('yyyyMMdd_HHmmss'))"
  $env:STUDENT_ID = "23120073"; $env:RUN_TS = $ts; $env:REPORT_DIR = $dir
  npx playwright test tests/<feature>.spec.ts --project=$b
}
```
