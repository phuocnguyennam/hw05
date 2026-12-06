# Báo Cáo Thiết Kế & Chuẩn Hóa Kịch Bản Kiểm Thử API — EShop SUT (HW06-AI)
| Thông tin | Nội dung |
|---|---|
| **Họ và tên** | `Nguyễn Nam Phước` |
| **MSSV** | 23120073 |
| **Mã bài tập** | HW06-AI – API Testing |
| **Hệ thống kiểm thử (SUT)** | EShop – https://github.com/ttbhanh/eshop-sut |

- **Cơ sở đặc tả:** `api_specification.md` & `README.md` (System Requirements Specification — EShop v2.0)
- **Tài liệu nguồn đối chiếu:**
  - Bản nháp AI & kết quả Human Audit: [api_test_cases.md](./api_test_cases.md)
  - Kho kịch bản mở rộng tham khảo: [api_test_cases_extension.md](./api_test_cases_extension.md) *(đã tuyển chọn **5 kịch bản rõ ràng nhất**, chạy được hoàn toàn trên Postman + Newman, đáp ứng yêu cầu mục 6.3 — Extend)*
- **Base URL:** `http://localhost:3000`
- **Header định danh bắt buộc (mục 6.4):** `X-Student-Id: 23120073` *(gắn tự động qua Pre-request Script của Postman)*
- **Phạm vi API (3 Pool):**
  1. **Pool A — FR-01:** Đăng ký tài khoản (`POST /api/register`) — **43 kịch bản chính thức**
  2. **Pool B — FR-08:** Thanh toán / Checkout (`POST /api/checkout`) — **43 kịch bản chính thức**
  3. **Pool C — FR-17:** Quản lý Mã Giảm Giá (`GET /api/coupons`, `POST /api/admin/coupons`, `DELETE /api/admin/coupons/:id`) — **50 kịch bản chính thức**
- **Tổng số kịch bản chính thức:** **136 kịch bản** (100% đã chuẩn hóa theo ISTQB CTFL v4.0, đạt ≥ 35 kịch bản/API).

---

## 1. Tổng Quan Quá Trình Audit, Chuẩn Hóa & Mở Rộng

### 1.1 So sánh Trước và Sau khi Chuẩn Hóa

| Nhóm API | Bản nháp AI | Kết quả Audit (VALID / INVALID / INCOMPLETE) | Sau khi sửa & tách (Refactored) | Kịch bản bổ sung | **Tổng chính thức (100% VALID)** |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **FR-01** `POST /api/register` | 38 | 27 / 3 / 8 | 42 | +1 (`EXT-FR01-01`) | **43** |
| **FR-08** `POST /api/checkout` | 38 | 21 / 2 / 15 | 41 | +2 (`EXT-FR08-01`, `EXT-FR08-06`) | **43** |
| **FR-17** Coupon CRUD | 39 | 26 / 0 / 13 | 48 | +2 (`EXT-FR17-02`, `EXT-FR17-06`) | **50** |
| **Tổng cộng** | **115** | **74 / 5 / 36** | **131** | **+5** | **136** |

### 1.2 Phân Bổ Theo 4 Trụ Cột Kiểm Thử (Chính Thức)

| Nhóm API | Domain Partitions & BVA | State Transitions | Security (SEC-01–07) | Schema Validation | Tổng cộng |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **FR-01** | 23 | 6 | 10 | 4 | **43** |
| **FR-08** | 18 | 8 | 12 | 5 | **43** |
| **FR-17** | 26 | 8 | 11 | 5 | **50** |
| **Tổng** | **67** | **22** | **33** | **14** | **136** |

### 1.3 5 Kịch Bản Mở Rộng (Extend) & Lý Do AI Bỏ Sót (Mục 6.3)

| # | Mã TC | API | Nhóm | Mô tả ngắn | Nguyên nhân AI bỏ sót *(Prompt / Model / API Characteristics)* |
| :---: | :--- | :---: | :---: | :--- | :--- |
| 1 | **EXT-FR01-01** | FR-01 | Security | Lách kiểm tra trùng email bằng khoảng trắng đầu/cuối (`" test@eshop.com "`) | **Đặc điểm đặc tả & Prompt:** Đặc tả chỉ yêu cầu email "duy nhất", không nêu quy tắc `trim()`. AI chỉ suy ra biến thể hoa/thường (`TC-FR01-23`) mà bỏ qua chuẩn hóa khoảng trắng. |
| 2 | **EXT-FR08-01** | FR-08 | Security | Sửa giá sản phẩm từ trước trong giỏ (`POST /api/cart` với `price: 1`) rồi mới checkout | **Chất lượng Prompt & Đặc điểm API:** Khi prompt tập trung vào endpoint `POST /api/checkout`, AI mặc định dữ liệu giỏ hàng đã tin cậy, bỏ qua việc đặc tả §4.2 cho phép client tự gửi `price` vào giỏ. |
| 3 | **EXT-FR08-06** | FR-08 | State | Kiểm tra xóa giỏ thật qua 2 chu kỳ liên tiếp (`Non-Empty → Empty → Non-Empty → Empty`) | **Giới hạn Model:** AI chỉ kiểm chứng 1 lần (`GET /api/cart` trả `[]` ở `TC-FR08-18`), không kiểm tra vòng lặp thứ hai để phát hiện lỗi giỏ không xóa sạch hoặc cộng dồn SP cũ sang đơn mới. |
| 4 | **EXT-FR17-02** | FR-17 | Security | Mass Assignment khi tạo coupon (`id: 1`, `is_active: 0`, `used_count: -100`) | **Giới hạn Model:** AI áp dụng Mass Assignment cho API người dùng (FR-01, FR-08) nhưng bỏ sót ở API Admin vì ngầm mặc định request từ Admin là đáng tin cậy. |
| 5 | **EXT-FR17-06** | FR-17 | State | Tính cô lập khi xóa: xóa `ISO-A` không ảnh hưởng `ISO-B` và các mã seed | **Giới hạn Model:** `TC-FR17-24` chỉ kiểm tra điều kiện cần (mã bị xóa biến mất) mà bỏ qua tác động phụ (ví dụ điều kiện `WHERE` sai làm xóa nhầm các mã khác). |

### 1.4 Danh Mục Spec Gaps & Assumptions Ghi Nhận

| Mã | Phạm vi | Mô tả Spec Gap / Assumption | Cách xử lý trong Test Suite |
| :--- | :--- | :--- | :--- |
| **SG-01** | FR-08 (§4.3) | `api_specification.md` không định nghĩa JSON response của `POST /api/checkout`. | Chốt schema thực tế của SUT (`{"message": "Checkout successful", "orderId": <int>}`) trong `TC-FR08-35` và ghi nhận Spec Gap. |
| **SG-02** | FR-08 (§4.5) | `api_specification.md` không liệt kê các trường của `GET /api/orders/:id`. | Chốt schema thực tế từ bảng `orders` (`id`, `user_id`, `total_amount`, `status`, `shipping_address`, `created_at`) trong `TC-FR08-36`. |
| **SG-03** | FR-17 (§6.4) | `api_specification.md` không định nghĩa JSON response của `POST /api/admin/coupons`. | Chốt schema thực tế (`{"message": "Coupon created", "id": <int>}`) trong `TC-FR17-37`. |
| **SG-04** | FR-02 / SEC-02 | Token từ `POST /api/login` của SUT hiện không thiết lập claim `exp` (`expiresIn`). | Ghi nhận trong `TC-FR08-26`; tạo token hết hạn bằng `SECRET_KEY` local để kiểm tra `jwt.verify()`. |
| **AS-01** | FR-01 / FR-08 | Đặc tả không quy định độ dài tối thiểu/tối đa cho `name` và `shipping_address`. | Loại bỏ giới hạn tự đặt (`255`, `500`); dùng `len = 1` làm biên tối thiểu gắn `[Assumption]` và chuỗi `10.000` ký tự cho kiểm thử Robustness. |
| **AS-02** | FR-01 / FR-17 | Đặc tả yêu cầu `email` và `code` "duy nhất" nhưng không nêu rõ case-insensitive. | Gắn nhãn `[Assumption]` cho `TC-FR01-23` và `TC-FR17-23`. |
| **AS-03** | FR-17 | Đặc tả chỉ đưa ví dụ `expired_at: "2025-01-31"`, không bắt buộc rõ định dạng ISO. | Gắn nhãn `[Assumption]` cho `TC-FR17-17a`. |

### 1.5 Tóm Tắt Các Chỉnh Sửa Từ Bản Audit (5 INVALID & 36 INCOMPLETE)

- **Sửa 5 ca `INVALID`:**
  - `TC-FR01-07`: Loại bỏ ràng buộc độ dài `>255` (không có trong FR-01) và tách khỏi lỗi sai kiểu; giữ duy nhất kiểm tra `"name": 123456`.
  - `TC-FR01-19`: Thay `"Password123#"` (trùng phân vùng với `TC-FR01-18`) bằng `"Password123!#"` với kỳ vọng `200 OK` (FR-01 chỉ yêu cầu có ≥ 1 ký tự trong `@$!%*?&`, không cấm ký tự khác).
  - `TC-FR01-28`: Thay payload có khoảng trắng bằng `"x'or'1'='1@domain.com"` để vượt qua bước kiểm tra định dạng email và chạm tới tầng DB.
  - `TC-FR08-10`: Loại bỏ giới hạn `500` ký tự tự đặt và oracle mơ hồ; chuyển thành TC Robustness chuỗi `10.000` ký tự với oracle duy nhất (không `5xx`, server không treo).
  - `TC-FR08-11`: Xóa phương án oracle sai "`400` nếu bắt buộc"; chốt duy nhất `200`/`201` + `GET /api/orders/:id` có `total_amount = 200000` theo đúng FR-08.
- **Sửa 36 ca `INCOMPLETE`:**
  - **Tách 15 ca gộp nhiều phân vùng / endpoint:** `TC-FR01-11` (`a/b`), `TC-FR01-12` (`a/b`), `TC-FR01-20` (`a/b`), `TC-FR01-27` (`a/b`), `TC-FR08-09` (`a/b/c`), `TC-FR08-37` (`a/b`), `TC-FR17-03` (`a/b`), `TC-FR17-06` (`a/b`), `TC-FR17-15` (`a/b`), `TC-FR17-17` (`a/b`), `TC-FR17-18` (`a/b`), `TC-FR17-20` (`a/b`), `TC-FR17-29` (`a/b`), `TC-FR17-34` (`a/b`, bổ sung URL-encode), `TC-FR17-39` (`a/b`).
  - **Bổ sung bước kiểm chứng trạng thái lưu trữ (`GET /api/orders/:id`, `my-orders`, `GET /api/coupons`, DB):** `TC-FR08-12`, `13`, `14`, `28`, `29`, `31`, `32`; `TC-FR01-26`, `27b`; `TC-FR17-26` (bổ sung đủ `total_amount`, `user_id`, token để cô lập C1).
  - **Sửa dữ liệu gây che lỗi / biên chưa đúng:** `TC-FR01-17` (`"Password!@$"`), `TC-FR08-05` (`"A"` 1 ký tự), `TC-FR08-16` (đổi tên "giá trị lớn", dùng SP seed `MacBook Pro M3`).
  - **Chuẩn hóa phạm vi API cho SEC-04 (XSS) & JWT hết hạn:** `TC-FR01-30`, `TC-FR08-33`, `TC-FR17-35`, `TC-FR08-26`.
  - **Chốt Schema xác định & gắn `[Spec Gap]` / `[Assumption]`:** `TC-FR01-23`, `TC-FR08-35`, `TC-FR08-36`, `TC-FR17-23`, `TC-FR17-37`.

### 1.6 Kết Quả Thực Thi Newman (Pass / Fail Summary)

- **Môi trường chạy:** `http://localhost:3000` (Header: `X-Student-Id: 23120073`)
- **Báo cáo Newman HTML:** [newman_report_23120073.html](./reports/newman_report_23120073.html)
- **Thống kê Newman CLI:** `163` requests (0 lỗi mạng) · `384` assertions (**306 Pass**, **78 Fail**)

| Nhóm API | Tổng TC | ✅ PASS | ❌ FAIL *(Phát hiện Bug SUT)* | Tỉ lệ Pass |
| :--- | :---: | :---: | :---: | :---: |
| **FR-01** (`POST /api/register`) | 43 | 16 | 27 | 37.2% |
| **FR-08** (`POST /api/checkout`) | 43 | 22 | 21 | 51.2% |
| **FR-17** (Coupon CRUD) | 50 | 21 | 29 | 42.0% |
| **Tổng cộng** | **136** | **59** | **77** | **43.4%** |

---

# PHẦN 1: FR-01 — Đăng ký tài khoản (`POST /api/register`) — 43 Kịch Bản

## 1.1 Tóm tắt Đặc tả & Phân vùng Tham số (Đã chuẩn hóa)
- **Endpoint:** `POST /api/register` | **Headers:** `Content-Type: application/json`, `X-Student-Id: 23120073`
- **Phản hồi thành công theo đặc tả (`200 OK`):** `{"message": "User registered successfully", "id": <integer>}`
- **Phân vùng tham số:**
  - `name`: Hợp lệ (chuỗi không rỗng, ASCII/UTF-8, biên dưới `len = 1` `[Assumption]`) vs. Không hợp lệ (rỗng `""`, chỉ khoảng trắng, thiếu trường, sai kiểu dữ liệu).
  - `email`: Hợp lệ (định dạng `user@domain.com`, gồm subdomain/`+`/`.`, duy nhất) vs. Không hợp lệ (thiếu `@`, thiếu TLD, chứa khoảng trắng, nhiều `@`, rỗng, thiếu trường, đã tồn tại).
  - `password`: Hợp lệ (`len >= 8`, có ≥ 1 chữ hoa, ≥ 1 chữ thường, ≥ 1 chữ số, ≥ 1 ký tự đặc biệt trong `@$!%*?&`; được phép chứa thêm ký tự khác) vs. Không hợp lệ (`len = 7`, thiếu chữ hoa, thiếu chữ thường, thiếu chữ số, thiếu ký tự đặc biệt trong tập, `null`, sai kiểu).

## 1.2 Danh sách 43 Kịch bản Chính thức (FR-01)

### A. Phân vùng tương đương & Giá trị biên (23 kịch bản)

| ID | Tên kịch bản | Tham số & Phân vùng | Điều kiện tiên quyết | Request Body / Input | Kết quả mong đợi | Nguồn / Ghi chú | Kết quả (Newman) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-FR01-01** | Đăng ký thành công với dữ liệu hợp lệ chuẩn | `name`, `email`, `password`: Hợp lệ (Nominal) | Email `nguyenvana@domain.com` chưa tồn tại | `{"name":"Nguyen Van A","email":"nguyenvana@domain.com","password":"Password123!"}` | HTTP `200 OK`; trả về `{"message":"User registered successfully","id":<int>}`. | AI-Valid | ✅ **PASS** |
| **TC-FR01-02** | `name` độ dài biên dưới (1 ký tự) | `name`: Biên hợp lệ (`len = 1`) | Email chưa tồn tại | `{"name":"A","email":"minname@domain.com","password":"Password123!"}` | HTTP `200 OK`; tài khoản tạo thành công với `name = "A"`. | AI-Valid `[Assumption]` | ✅ **PASS** |
| **TC-FR01-03** | `name` chứa ký tự tiếng Việt có dấu | `name`: Hợp lệ (Unicode UTF-8) | Email chưa tồn tại | `{"name":"Nguyễn Văn Ánh Dương","email":"vnname@domain.com","password":"Password123!"}` | HTTP `200 OK`; sau khi login gọi `GET /api/users/me` xác nhận lưu nguyên vẹn tiếng Việt. | AI-Valid | ✅ **PASS** |
| **TC-FR01-04** | `name` rỗng (`""`) | `name`: Không hợp lệ (Rỗng) | Email chưa tồn tại | `{"name":"","email":"emptyname@domain.com","password":"Password123!"}` | HTTP `400 Bad Request`; báo lỗi `name` bắt buộc, không tạo user. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-05** | `name` chỉ gồm khoảng trắng | `name`: Không hợp lệ (Whitespace only) | Email chưa tồn tại | `{"name":"     ","email":"spacename@domain.com","password":"Password123!"}` | HTTP `400 Bad Request`; từ chối `name` chỉ có khoảng trắng. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-06** | Thiếu trường `name` | `name`: Không hợp lệ (Missing field) | Email chưa tồn tại | `{"email":"noname@domain.com","password":"Password123!"}` | HTTP `400 Bad Request`; báo thiếu trường `name`. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-07** | `name` sai kiểu dữ liệu (number) | `name`: Không hợp lệ (Wrong type) | Email chưa tồn tại | `{"name":123456,"email":"intname@domain.com","password":"Password123!"}` | HTTP `400 Bad Request`; từ chối `name` không phải chuỗi, không tạo user. | AI-Fixed *(từ INVALID)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-08** | `email` hợp lệ có dấu `+` và subdomain | `email`: Hợp lệ (RFC 5322 complex) | Email chưa tồn tại | `{"name":"User Plus","email":"user.test+01@sub.domain.com","password":"Password123!"}` | HTTP `200 OK`; đăng ký thành công. | AI-Valid | ✅ **PASS** |
| **TC-FR01-09** | `email` thiếu ký tự `@` | `email`: Không hợp lệ (No `@`) | Không có | `{"name":"User A","email":"testdomain.com","password":"Password123!"}` | HTTP `400 Bad Request`; báo lỗi định dạng email. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-10** | `email` thiếu phần TLD (`.com`, `.vn`...) | `email`: Không hợp lệ (Missing TLD) | Không có | `{"name":"User A","email":"test@domain","password":"Password123!"}` | HTTP `400 Bad Request`; báo lỗi định dạng email theo mẫu `user@domain.com`. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-11a** | `email` chứa khoảng trắng | `email`: Không hợp lệ (Contains space) | Không có | `{"name":"User A","email":"te st@domain.com","password":"Password123!"}` | HTTP `400 Bad Request`; từ chối email có khoảng trắng. | AI-Fixed *(tách từ TC-11)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-11b** | `email` chứa nhiều ký tự `@` | `email`: Không hợp lệ (Multiple `@`) | Không có | `{"name":"User A","email":"test@@domain.com","password":"Password123!"}` | HTTP `400 Bad Request`; từ chối email có nhiều `@`. | AI-Fixed *(tách từ TC-11)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-12a** | `email` rỗng (`""`) | `email`: Không hợp lệ (Empty) | Không có | `{"name":"User A","email":"","password":"Password123!"}` | HTTP `400 Bad Request`; báo `email` không được để trống. | AI-Fixed *(tách từ TC-12)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-12b** | Thiếu trường `email` | `email`: Không hợp lệ (Missing field) | Không có | `{"name":"User A","password":"Password123!"}` | HTTP `400 Bad Request`; báo thiếu trường `email`. | AI-Fixed *(tách từ TC-12)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-13** | `password` đúng biên dưới 8 ký tự, đủ 4 nhóm | `password`: Biên hợp lệ (`len = 8`) | Email chưa tồn tại | `{"name":"User BVA","email":"pw8@domain.com","password":"Abc123!@"}` | HTTP `200 OK`; đăng ký thành công. | AI-Valid | ✅ **PASS** |
| **TC-FR01-14** | `password` ngay dưới biên (7 ký tự) | `password`: Biên không hợp lệ (`len = 7`) | Email chưa tồn tại | `{"name":"User BVA","email":"pw7@domain.com","password":"Ab123!@"}` | HTTP `400 Bad Request`; báo mật khẩu phải tối thiểu 8 ký tự. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-15** | `password` thiếu chữ hoa (`A-Z`) | `password`: Không hợp lệ (No uppercase) | Email chưa tồn tại | `{"name":"User P","email":"noupper@domain.com","password":"password123!"}` | HTTP `400 Bad Request`; báo thiếu chữ hoa. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-16** | `password` thiếu chữ thường (`a-z`) | `password`: Không hợp lệ (No lowercase) | Email chưa tồn tại | `{"name":"User P","email":"nolower@domain.com","password":"PASSWORD123!"}` | HTTP `400 Bad Request`; báo thiếu chữ thường. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-17** | `password` thiếu chữ số (`0-9`) | `password`: Không hợp lệ (No digit) | Email chưa tồn tại | `{"name":"User P","email":"nodigit@domain.com","password":"Password!@$"}` | HTTP `400 Bad Request`; chỉ vi phạm thiếu chữ số (`!@$` đều thuộc tập hợp lệ). | AI-Fixed *(từ INCOMPLETE)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-18** | `password` thiếu ký tự đặc biệt trong tập `@$!%*?&` | `password`: Không hợp lệ (No special char) | Email chưa tồn tại | `{"name":"User P","email":"nospec@domain.com","password":"Password1234"}` | HTTP `400 Bad Request`; báo thiếu ký tự đặc biệt (`@$!%*?&`). | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-19** | `password` đủ 4 nhóm hợp lệ kèm ký tự đặc biệt ngoài tập (`#`) | `password`: Hợp lệ mở rộng (`!` + `#`) | Email chưa tồn tại | `{"name":"User P","email":"extraspec@domain.com","password":"Password123!#"}` | HTTP `200 OK` (FR-01 chỉ yêu cầu có ít nhất 1 ký tự trong `@$!%*?&`, không cấm ký tự khác). | AI-Fixed *(từ INVALID)* `[Assumption]` | ✅ **PASS** |
| **TC-FR01-20a** | `password` là `null` | `password`: Không hợp lệ (`null`) | Email chưa tồn tại | `{"name":"User P","email":"nullpw@domain.com","password":null}` | HTTP `400 Bad Request`; không lỗi `500`. | AI-Fixed *(tách từ TC-20)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-20b** | `password` sai kiểu dữ liệu (number) | `password`: Không hợp lệ (Wrong type) | Email chưa tồn tại | `{"name":"User P","email":"numpw@domain.com","password":12345678}` | HTTP `400 Bad Request`; từ chối mật khẩu không phải chuỗi, không lỗi `500`. | AI-Fixed *(tách từ TC-20)* | ❌ **FAIL** (HTTP 200) |

### B. Chuyển đổi trạng thái (6 kịch bản)

| ID | Tên kịch bản | Chuyển đổi trạng thái | Điều kiện tiên quyết | Hành động / Input | Kết quả mong đợi | Nguồn / Ghi chú | Kết quả (Newman) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-FR01-21** | Chuyển từ `Unregistered` sang `Registered` | `Unregistered` → `Registered` | Email `state01@domain.com` chưa tồn tại | `POST /api/register` với dữ liệu hợp lệ | HTTP `200 OK`, trả về `id` mới; bản ghi tồn tại trong hệ thống. | AI-Valid | ✅ **PASS** |
| **TC-FR01-22** | Chặn đăng ký trùng email ở trạng thái `Registered` | `Registered` → `Registered` (Reject) | Email `state01@domain.com` đã tồn tại | `POST /api/register` lại cùng email `state01@domain.com` | HTTP `400`/`409 Conflict`; không tạo bản ghi thứ 2. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-23** | Chặn đăng ký trùng email khác chữ hoa/thường | `Registered` → `Registered` (Reject) | Email `state01@domain.com` đã tồn tại | `POST /api/register` với `"email":"STATE01@DOMAIN.COM"` | HTTP `400`/`409 Conflict`; email so sánh không phân biệt hoa/thường, không tạo trùng. | AI-Fixed `[Assumption]` | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-24** | Chuyển từ `Registered` sang `Authenticated` ngay sau đăng ký | `Registered` → `Authenticated` | Vừa đăng ký `state02@domain.com` / `Password123!` | `POST /api/login` với đúng cặp email/password vừa tạo | HTTP `200 OK`; trả về JWT `token` hợp lệ và đối tượng `user` khớp thông tin. | AI-Valid | ✅ **PASS** |
| **TC-FR01-25** | Đăng ký thất bại (lỗi `password`) không làm bẩn trạng thái `Unregistered` | `Unregistered` → `Unregistered` → `Registered` | Email `retry@domain.com` chưa tồn tại | Bước 1: đăng ký với `"password":"123"`. Bước 2: đăng ký lại với `"Password123!"` | Bước 1: `400`. Bước 2: `200 OK` (lần lỗi không tạo bản ghi rác khóa email). | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-26** | Tái đăng ký sau khi tài khoản bị Admin xóa | `Registered` → `Deleted` → `Registered` | Có Admin JWT token; tạo `reborn@domain.com` (`id = X`), sau đó Admin gọi `DELETE /api/admin/users/X` | Bước 1: `POST /api/register` lại `reborn@domain.com` với mật khẩu mới. Bước 2: `POST /api/login` & `GET /api/orders/my-orders` | Bước 1: `200 OK`. Bước 2: login thành công bằng mật khẩu mới; `my-orders` trả về `[]` (không thừa kế dữ liệu tài khoản cũ). | AI-Fixed *(từ INCOMPLETE)* | ✅ **PASS** |

### C. Bảo mật — SEC-01 đến SEC-07 (10 kịch bản)

| ID | Tên kịch bản | Mã bảo mật | Điều kiện tiên quyết | Request / Các bước kiểm chứng | Kết quả mong đợi | Nguồn / Ghi chú | Kết quả (Newman) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-FR01-27a** | API không rò rỉ trường `password` sau khi đăng ký | **SEC-01** | Đăng ký `sec01@domain.com` / `Password123!`; có token user & token admin | Gọi `GET /api/users/me` (user token) và `GET /api/admin/users` (admin token) | Cả hai response JSON KHÔNG chứa trường `password` (hoặc không lộ plaintext). | AI-Fixed *(tách từ TC-27)* | ❌ **FAIL** (Lộ `password` plaintext) |
| **TC-FR01-27b** | Kiểm tra mật khẩu trong CSDL không lưu plaintext | **SEC-01** | Vừa đăng ký `sec01@domain.com` / `Password123!` | Truy vấn `backend/database.sqlite`: `SELECT password FROM users WHERE email='sec01@domain.com'` | Giá trị cột `password` phải là chuỗi hash (ví dụ `$2a$`/`$2b$` của bcrypt), KHÔNG bằng `"Password123!"`. | AI-Fixed *(tách từ TC-27, DB Check)* | ❌ **FAIL** (Lưu `password` plaintext trong DB) |
| **TC-FR01-28** | SQL Injection trong `email` giữ đúng định dạng email | **SEC-05** | Email chưa tồn tại; có Admin token để kiểm chứng | Bước 1: `{"name":"S","email":"x'or'1'='1@domain.com","password":"Password123!"}`. Bước 2: `GET /api/admin/users` | Không `500`, không lộ lỗi SQLite; nếu tạo thành công thì email lưu nguyên văn; bảng `users` toàn vẹn. | AI-Fixed *(từ INVALID)* | ✅ **PASS** |
| **TC-FR01-29** | SQL Injection trong trường `name` | **SEC-05** | Email `sqli_name@domain.com` chưa tồn tại; có Admin token | Bước 1: `{"name":"Robert'); DROP TABLE users;--","email":"sqli_name@domain.com","password":"Password123!"}`. Bước 2: `GET /api/admin/users` | Không thực thi lệnh SQL, không `500`; Bước 2 trả về `200 OK` chứng minh bảng `users` còn nguyên vẹn. | AI-Valid | ✅ **PASS** |
| **TC-FR01-30** | Lưu trữ payload XSS trong `name` ở tầng API | **SEC-04** | Email `xss01@domain.com` chưa tồn tại | Bước 1: `{"name":"<script>alert('XSS')</script>","email":"xss01@domain.com","password":"Password123!"}`. Bước 2: Login & `GET /api/users/me` | Response luôn có `Content-Type: application/json`, không `500`; ghi nhận chuỗi lưu (raw/escaped). *(Phần không thực thi JS khi hiển thị chuyển sang GUI Test trang Admin)*. | AI-Fixed *(từ INCOMPLETE)* | ✅ **PASS** |
| **TC-FR01-31** | Leo thang đặc quyền qua Mass Assignment (`role: "admin"`) | **SEC-03, SEC-06** | Email `escalate@domain.com` chưa tồn tại | Bước 1: gửi body hợp lệ kèm `"role":"admin"`. Bước 2: Login và gọi `GET /api/admin/users` | Bước 1: bỏ qua `role` (hoặc `400`). Bước 2: `user.role === "user"` và bị chặn `403 Forbidden` khi gọi API Admin. | AI-Valid | ✅ **PASS** |
| **TC-FR01-32** | Mass Assignment ghi đè `id` tài khoản Admin | **SEC-03, SEC-06** | Admin mặc định `admin@eshop.com` có `id = 1` | Bước 1: gửi body hợp lệ kèm `"id": 1`. Bước 2: Login bằng `admin@eshop.com` / `Admin123!` | Hệ thống sinh `id` mới (`id != 1`); tài khoản Admin `id = 1` vẫn đăng nhập bình thường và giữ nguyên `role = "admin"`. | AI-Valid | ✅ **PASS** |
| **TC-FR01-33** | Gửi JSON sai cú pháp (Malformed JSON) | **Hardening** | Không có | Header `Content-Type: application/json`, body raw: `{"name":"A", "email":` | HTTP `400 Bad Request`; không trả `500`, không rò rỉ stack trace / đường dẫn file server. | AI-Valid | ❌ **FAIL** (HTTP 400, lộ stack trace) |
| **TC-FR01-34** | Gửi sai `Content-Type` (`text/plain`) | **Input Validation** | Không có | Header `Content-Type: text/plain`, body chuỗi JSON hợp lệ | HTTP `400` hoặc `415 Unsupported Media Type`; không crash `500`. | AI-Valid | ❌ **FAIL** (HTTP 500) |
| **EXT-FR01-01** | Lách kiểm tra trùng email bằng khoảng trắng đầu/cuối | **Security / Input Norm** | Email seed `test@eshop.com` đã tồn tại | `{"name":"Dup","email":" test@eshop.com ","password":"Password123!"}` | HTTP `400`/`409`; email được trim trước khi kiểm tra trùng, không tạo bản ghi thứ 2. | **Human-Ext (#1)** | ❌ **FAIL** (HTTP 200) |

### D. Kiểm tra cấu trúc phản hồi — Schema Validation (4 kịch bản)

| ID | Tên kịch bản | Mục tiêu kiểm tra | Điều kiện tiên quyết | Request Input | Kết quả mong đợi (Schema & Contract) | Nguồn / Ghi chú | Kết quả (Newman) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-FR01-35** | Kiểm tra chính xác Schema thành công (`200 OK`) | Exact schema match | Email `schema01@domain.com` chưa tồn tại | Payload hợp lệ chuẩn | HTTP `200 OK`, `Content-Type: application/json`; Body chứa đúng 2 khóa: `message` (`"User registered successfully"`) và `id` (`integer > 0`). | AI-Valid | ✅ **PASS** |
| **TC-FR01-36** | Đảm bảo không rò rỉ trường nhạy cảm trong phản hồi | No sensitive data leak | Email `schema02@domain.com` chưa tồn tại | Payload hợp lệ chuẩn | Body JSON KHÔNG chứa `password`, `password_hash`, `resetToken`, `sql`, `stack`. | AI-Valid | ✅ **PASS** |
| **TC-FR01-37** | Kiểm tra Schema lỗi khi gửi body rỗng `{}` | Error schema | Không có | Body `{}` | HTTP `400 Bad Request`, `Content-Type: application/json`; chứa `error`/`message` (string không rỗng), KHÔNG có `id`. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR01-38** | Kiểm tra Schema lỗi khi đăng ký trùng email | Conflict error schema | Email `test@eshop.com` đã tồn tại | `{"name":"Dup","email":"test@eshop.com","password":"Password123!"}` | HTTP `400`/`409`, `Content-Type: application/json`; chứa `error`/`message`, KHÔNG trả `id` tài khoản đã tồn tại. | AI-Valid | ❌ **FAIL** (HTTP 200) |

---

# PHẦN 2: FR-08 — Thanh toán / Checkout (`POST /api/checkout`) — 43 Kịch Bản

## 2.1 Tóm tắt Đặc tả & Phân vùng Tham số (Đã chuẩn hóa)
- **Endpoint:** `POST /api/checkout` | **Headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`, `X-Student-Id: 23120073`
- **Yêu cầu cốt lõi (FR-08):** Phải đăng nhập; **Backend tự tính lại tổng tiền từ giỏ hàng** (không chấp nhận `total_amount` từ client); sau thanh toán thành công phải xóa sạch giỏ hàng và tạo đơn ở trạng thái `pending`.
- **Schema thực tế ghi nhận `[Spec Gap SG-01, SG-02]`:**
  - `POST /api/checkout` (`200 OK`): `{"message": "Checkout successful", "orderId": <integer>}`
  - `GET /api/orders/:id` (`200 OK`): `{"id": <int>, "user_id": <int>, "total_amount": <number>, "status": "pending", "shipping_address": <string>, "created_at": <string>}`

## 2.2 Danh sách 43 Kịch bản Chính thức (FR-08)

### A. Phân vùng tương đương & Giá trị biên (18 kịch bản)

| ID | Tên kịch bản | Tham số & Phân vùng | Điều kiện tiên quyết | Request Body / Các bước | Kết quả mong đợi | Nguồn / Ghi chú | Kết quả (Newman) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-FR08-01** | Checkout thành công với 1 sản phẩm (`qty = 1`) | Giỏ: 1 SP (`100k × 1`); Địa chỉ hợp lệ | User login; `POST /api/cart` SP giá `100000`, `qty = 1` | `{"total_amount":100000,"shipping_address":"123 Le Loi, Q1, TP.HCM"}` | HTTP `200`/`201`; `GET /api/orders/<orderId>` có `total_amount = 100000`, `status = "pending"`. | AI-Valid | ✅ **PASS** |
| **TC-FR08-02** | Checkout thành công với 1 sản phẩm (`qty > 1`) | Giỏ: 1 SP (`100k × 5`) | User login; giỏ có SP giá `100000`, `qty = 5` | `{"total_amount":500000,"shipping_address":"45 Nguyen Hue, Q1, TP.HCM"}` | HTTP `200`/`201`; `GET /api/orders/<orderId>` có `total_amount = 500000`. | AI-Valid | ✅ **PASS** |
| **TC-FR08-03** | Checkout thành công với nhiều sản phẩm khác nhau | Giỏ: Nhiều SP (`100k×2 + 150k×1`) | User login; giỏ có SP1 (`100000×2`) & SP2 (`150000×1`) | `{"total_amount":350000,"shipping_address":"78 Tran Hung Dao, Q5, TP.HCM"}` | HTTP `200`/`201`; `GET /api/orders/<orderId>` có `total_amount = 350000`. | AI-Valid | ✅ **PASS** |
| **TC-FR08-04** | `shipping_address` tiếng Việt có dấu & ký tự địa chỉ | `shipping_address`: Hợp lệ (UTF-8) | User login; giỏ có SP (`200000`) | `{"total_amount":200000,"shipping_address":"Số 12/4B Đường 3/2, P.14, Q.10, TP. Hồ Chí Minh"}` | HTTP `200`/`201`; `GET /api/orders/<orderId>` lưu nguyên vẹn địa chỉ tiếng Việt. | AI-Valid | ✅ **PASS** |
| **TC-FR08-05** | `shipping_address` độ dài tối thiểu (1 ký tự) | `shipping_address`: Biên dưới (`len = 1`) | User login; giỏ có SP (`200000`) | `{"total_amount":200000,"shipping_address":"A"}` | HTTP `200`/`201`; chấp nhận chuỗi không rỗng 1 ký tự. | AI-Fixed *(từ INCOMPLETE)* `[Assumption]` | ✅ **PASS** |
| **TC-FR08-06** | `shipping_address` rỗng (`""`) | `shipping_address`: Không hợp lệ (Rỗng) | User login; giỏ có SP (`200000`) | `{"total_amount":200000,"shipping_address":""}` | HTTP `400 Bad Request`; báo địa chỉ giao hàng bắt buộc. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR08-07** | `shipping_address` chỉ chứa khoảng trắng | `shipping_address`: Không hợp lệ (Whitespace) | User login; giỏ có SP (`200000`) | `{"total_amount":200000,"shipping_address":"     "}` | HTTP `400 Bad Request`; từ chối địa chỉ chỉ có khoảng trắng. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR08-08** | Thiếu trường `shipping_address` | `shipping_address`: Không hợp lệ (Missing) | User login; giỏ có SP (`200000`) | `{"total_amount":200000}` | HTTP `400 Bad Request`; báo thiếu trường `shipping_address`. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR08-09a** | `shipping_address` là `null` | `shipping_address`: Không hợp lệ (`null`) | User login; giỏ có SP (`200000`) | `{"total_amount":200000,"shipping_address":null}` | HTTP `400 Bad Request`; không lỗi `500`. | AI-Fixed *(tách từ TC-09)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR08-09b** | `shipping_address` sai kiểu dữ liệu (number) | `shipping_address`: Không hợp lệ (Number) | User login; giỏ có SP (`200000`) | `{"total_amount":200000,"shipping_address":12345}` | HTTP `400 Bad Request`; không lỗi `500`. | AI-Fixed *(tách từ TC-09)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR08-09c** | `shipping_address` sai kiểu dữ liệu (array) | `shipping_address`: Không hợp lệ (Array) | User login; giỏ có SP (`200000`) | `{"total_amount":200000,"shipping_address":["123 Le Loi"]}` | HTTP `400 Bad Request`; không lỗi `500`. | AI-Fixed *(tách từ TC-09)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR08-10** | Robustness: `shipping_address` chuỗi rất dài (`10.000` ký tự) | `shipping_address`: Robustness | User login; giỏ có SP (`200000`) | `{"total_amount":200000,"shipping_address":"A" * 10000}` | Không trả `5xx`, server không treo/crash (gọi `GET /api/products` sau đó vẫn `200 OK`). | AI-Fixed *(từ INVALID)* | ✅ **PASS** |
| **TC-FR08-11** | Không truyền trường `total_amount` trong body | `total_amount`: Omitted (Server tự tính) | User login; giỏ hàng thực tế = `200000` | Bước 1: `{"shipping_address":"123 Le Loi, TP.HCM"}`. Bước 2: `GET /api/orders/<orderId>` | Bước 1: HTTP `200`/`201`. Bước 2: `total_amount === 200000` (chứng minh backend tự tính từ giỏ hàng theo FR-08). | AI-Fixed *(từ INVALID)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR08-12** | `total_amount` client gửi lớn hơn tổng giỏ hàng | `total_amount`: Không khớp (Cao hơn) | User login; giỏ hàng thực tế = `200000` | Bước 1: `{"total_amount":9999999,"shipping_address":"123 Le Loi"}`. Bước 2: `GET /api/orders/<orderId>` | Bước 1: `200`/`201` (hoặc `400`). Nếu tạo đơn, Bước 2 phải có `total_amount === 200000`, KHÔNG lưu `9999999`. | AI-Fixed *(từ INCOMPLETE)* | ❌ **FAIL** (Lưu sai `total_amount` từ client) |
| **TC-FR08-13** | `total_amount` client gửi là chuỗi ký tự (`"hai tram ngan"`) | `total_amount`: Sai kiểu (String) | User login; giỏ hàng thực tế = `200000` | Bước 1: `{"total_amount":"hai tram ngan","shipping_address":"123 Le Loi"}`. Bước 2: `GET /api/orders/<orderId>` (nếu `200`) | Nếu tạo đơn, Bước 2 có `total_amount === 200000` (kiểu number, không `NaN`/chuỗi); nếu từ chối phải `400`, không `500`. | AI-Fixed *(từ INCOMPLETE)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR08-14** | `total_amount` client gửi là `null` | `total_amount`: Null | User login; giỏ hàng thực tế = `200000` | Bước 1: `{"total_amount":null,"shipping_address":"123 Le Loi"}`. Bước 2: `GET /api/orders/<orderId>` (nếu `200`) | Nếu tạo đơn, Bước 2 có `total_amount === 200000` (không lưu `null`); nếu từ chối phải `400`, không `500`. | AI-Fixed *(từ INCOMPLETE)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR08-15** | Tài khoản Admin hợp lệ thực hiện Checkout | Role: `admin` (Đã đăng nhập) | Admin login; giỏ có SP (`100000`) | `{"total_amount":100000,"shipping_address":"Admin Office, Q1"}` | HTTP `200`/`201`; Admin checkout thành công như người dùng đã đăng nhập. | AI-Valid | ✅ **PASS** |
| **TC-FR08-16** | Checkout đơn hàng có giá trị lớn (`90,000,000₫`) | Giỏ hàng: Giá trị lớn | User login; thêm SP seed `MacBook Pro M3` (`id=3`, giá `45000000`, `qty = 2`) | Bước 1: `{"total_amount":90000000,"shipping_address":"123 Le Loi"}`. Bước 2: `GET /api/orders/<orderId>` | HTTP `200`/`201`; Bước 2 xác nhận `total_amount === 90000000` chính xác. | AI-Fixed *(từ INCOMPLETE)* | ✅ **PASS** |

### B. Chuyển đổi trạng thái (8 kịch bản)

| ID | Tên kịch bản | Chuyển đổi trạng thái | Điều kiện tiên quyết | Hành động / Input | Kết quả mong đợi | Nguồn / Ghi chú | Kết quả (Newman) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-FR08-17** | Checkout khi giỏ hàng trống | `Cart: Empty` → `Cart: Empty` (Reject) | User login; `GET /api/cart` trả `[]` | `POST /api/checkout` với địa chỉ hợp lệ | HTTP `400 Bad Request`; báo giỏ hàng trống, không tạo đơn hàng mới. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR08-18** | Checkout thành công tự động xóa sạch giỏ hàng | `Cart: Non-Empty` → `Cart: Empty` + `Order: pending` | User login; giỏ có 2 SP | Bước 1: `POST /api/checkout` hợp lệ. Bước 2: `GET /api/cart` | Bước 1: `200`/`201`. Bước 2: `GET /api/cart` trả về `[]`. | AI-Valid | ❌ **FAIL** (Giỏ không bị xóa) |
| **TC-FR08-19** | Ngăn chặn Double Submit / Replay Checkout tuần tự | `Cart: Empty` (Post-Checkout) → Reject | Vừa hoàn tất `POST /api/checkout` thành công | Gửi lại y nguyên request `POST /api/checkout` lần 2 | HTTP `400 Bad Request`; không tạo đơn trùng lặp thứ 2. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR08-20** | Checkout thất bại do lỗi dữ liệu không làm mất giỏ hàng | `Cart: Non-Empty` → `Cart: Non-Empty` (Rollback) | User login; giỏ có 1 SP (`100000`) | Bước 1: `POST /api/checkout` với `shipping_address: ""`. Bước 2: `GET /api/cart` | Bước 1: `400`. Bước 2: Giỏ hàng vẫn còn nguyên 1 SP (`100000`). | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR08-21** | Checkout thất bại do lỗi xác thực không làm thay đổi giỏ hàng | `Cart: Non-Empty` → `Cart: Non-Empty` (No change) | User đã có 1 SP trong giỏ | Bước 1: `POST /api/checkout` với token sai. Bước 2: Dùng token đúng gọi `GET /api/cart` | Bước 1: `401`/`403`. Bước 2: Giỏ hàng nguyên vẹn, không có đơn mới. | AI-Valid | ✅ **PASS** |
| **TC-FR08-22** | Đơn hàng vừa tạo có trạng thái khởi tạo `pending` | `Order: Created` → `status = pending` | User vừa checkout tạo đơn `X` | Gọi `GET /api/orders/my-orders` và `GET /api/orders/X` | Đơn `X` xuất hiện với `status === "pending"`, đúng `total_amount` và `shipping_address`. | AI-Valid | ✅ **PASS** |
| **TC-FR08-23** | Đơn hàng tạo từ FR-08 chuyển sang `canceled` hợp lệ (FR-10) | `Order: pending` → `Order: canceled` | User vừa checkout tạo đơn `X` (`pending`) | `PUT /api/orders/X/cancel` bằng token chính chủ đơn | HTTP `200 OK`; `GET /api/orders/X` có `status === "canceled"`. | AI-Valid | ✅ **PASS** |
| **EXT-FR08-06** | Giỏ được xóa thật qua 2 chu kỳ mua hàng liên tiếp | `Non-Empty → Empty → Non-Empty → Empty` | User login | Bước 1: thêm SP A → checkout (đơn 1). Bước 2: thêm SP B → checkout (đơn 2). Bước 3: `GET /api/orders/<đơn 2>` | Đơn 2 chỉ tính giá SP B, không cộng dồn SP A từ chu kỳ trước. | **Human-Ext (#3)** | ❌ **FAIL** (Lưu sai `total_amount` từ client) |

### C. Bảo mật — SEC-02, SEC-04, SEC-05, SEC-06 & Business Logic (12 kịch bản)

| ID | Tên kịch bản | Mã bảo mật | Điều kiện tiên quyết | Request / Các bước kiểm chứng | Kết quả mong đợi | Nguồn / Ghi chú | Kết quả (Newman) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-FR08-24** | Checkout không có header `Authorization` | **SEC-02** | Không truyền header `Authorization` | `POST /api/checkout` với body hợp lệ | HTTP `401 Unauthorized`; từ chối truy cập. | AI-Valid | ✅ **PASS** |
| **TC-FR08-25** | Checkout với JWT Token giả mạo / sai chữ ký | **SEC-02** | Header `Authorization: Bearer fake.jwt.token` | `POST /api/checkout` với body hợp lệ | HTTP `401`/`403`; từ chối token không hợp lệ. | AI-Valid | ✅ **PASS** |
| **TC-FR08-26** | Checkout với JWT Token đã hết hạn (`exp` quá khứ) | **SEC-02** | Ký JWT local bằng `SECRET_KEY` trong `backend/server.js` với `exp = now - 60s`; user có giỏ không rỗng | `POST /api/checkout` kèm token hết hạn. Kiểm chứng: `GET /api/cart` bằng token hợp lệ | HTTP `401`/`403`; không tạo đơn, giỏ giữ nguyên. *(Ghi nhận SG-04: token từ `/api/login` hiện chưa đặt `exp`)*. | AI-Fixed *(từ INCOMPLETE)* | ✅ **PASS** |
| **TC-FR08-27** | Header `Authorization` sai định dạng (thiếu tiền tố `Bearer `) | **SEC-02** | Header `Authorization: <raw_token_without_Bearer>` | `POST /api/checkout` với body hợp lệ | HTTP `401 Unauthorized`; từ chối định dạng header sai chuẩn. | AI-Valid | ✅ **PASS** |
| **TC-FR08-28** | Price Tampering: `total_amount = 0` | **FR-08 / Business Logic** | User login; giỏ hàng thực tế = `200000` | Bước 1: `{"total_amount":0,"shipping_address":"123 Le Loi"}`. Bước 2: `GET /api/orders/<orderId>` (nếu `200`) | Nếu tạo đơn, Bước 2 phải có `total_amount === 200000` (hoặc Bước 1 `400`); tuyệt đối không lưu đơn `0₫`. | AI-Fixed *(từ INCOMPLETE)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR08-29** | Price Tampering: `total_amount` số âm (`-500000`) | **FR-08 / Business Logic** | User login; giỏ hàng thực tế = `200000` | Bước 1: `{"total_amount":-500000,"shipping_address":"123 Le Loi"}`. Bước 2: `GET /api/orders/<orderId>` (nếu `200`) | Nếu tạo đơn, Bước 2 phải có `total_amount === 200000` (hoặc Bước 1 `400`); tuyệt đối không lưu đơn âm. | AI-Fixed *(từ INCOMPLETE)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR08-30** | Price Tampering: `total_amount = 1` (nhỏ hơn thực tế) | **FR-08 / Business Logic** | User login; giỏ hàng thực tế = `500000` | Bước 1: `{"total_amount":1,"shipping_address":"123 Le Loi"}`. Bước 2: `GET /api/orders/<orderId>` | Bước 2 xác nhận `total_amount === 500000`, không phải `1`. | AI-Valid | ❌ **FAIL** (Lưu sai `total_amount` từ client) |
| **TC-FR08-31** | IDOR — Giả mạo `user_id` của người dùng khác trong body | **SEC-02 / IDOR** | User A (`id = 2`) login, giỏ có SP; User B (`id = 3`) đã tồn tại | Bước 1: User A gửi `{"user_id":3,"total_amount":200000,"shipping_address":"123 Le Loi"}`. Bước 2: User B và User A cùng gọi `GET /api/orders/my-orders` | Đơn mới chỉ xuất hiện ở User A (`user_id = 2`); danh sách đơn của User B không chứa đơn này. | AI-Fixed *(từ INCOMPLETE)* | ✅ **PASS** |
| **TC-FR08-32** | Mass Assignment — Cố tình đặt `status: "delivered"` khi checkout | **SEC-06 / State Integrity** | User login; giỏ có SP (`200000`) | Bước 1: `{"total_amount":200000,"shipping_address":"123 Le Loi","status":"delivered"}`. Bước 2: `GET /api/orders/<orderId>` | Bước 2 xác nhận `status === "pending"` (không phải `"delivered"`). | AI-Fixed *(từ INCOMPLETE)* | ✅ **PASS** |
| **TC-FR08-33** | Lưu trữ payload XSS trong `shipping_address` ở tầng API | **SEC-04 (FR-18)** | User login; giỏ có SP (`200000`) | Bước 1: `{"total_amount":200000,"shipping_address":"<img src=x onerror=alert('XSS')>"}`. Bước 2: `GET /api/orders/<orderId>` | Response có `Content-Type: application/json`, không `500`; ghi nhận chuỗi lưu. *(Phần không render HTML/JS thuộc GUI Test trang Admin Orders — FR-18)*. | AI-Fixed *(từ INCOMPLETE)* | ✅ **PASS** |
| **TC-FR08-34** | SQL Injection trong `shipping_address` | **SEC-05** | User login; giỏ có SP (`200000`) | Bước 1: `{"total_amount":200000,"shipping_address":"123 Le Loi'); DROP TABLE orders;--"}`. Bước 2: `GET /api/orders/my-orders` | Không lỗi `500`; bảng `orders` còn nguyên vẹn (Bước 2 trả `200 OK`). | AI-Valid | ✅ **PASS** |
| **EXT-FR08-01** | Giá trong giỏ bị sửa từ trước (`POST /api/cart`) rồi mới checkout | **FR-08 / Business Logic** | User login; SP `id = 1` có giá thật `30000000` (trong DB) | Setup: `POST /api/cart` `{"id":1,"name":"SP","price":1,"quantity":2}`. Test: `POST /api/checkout` `{"shipping_address":"123 Le Loi"}`. Kiểm chứng: `GET /api/orders/<orderId>` | `total_amount` phải tính theo giá sản phẩm trong DB (`60000000`), không phải `2`. | **Human-Ext (#2)** | ❌ **FAIL** (Lưu sai `total_amount` từ client) |

### D. Kiểm tra cấu trúc phản hồi — Schema Validation (5 kịch bản)

| ID | Tên kịch bản | Mục tiêu kiểm tra | Điều kiện tiên quyết | Request Input | Kết quả mong đợi (Schema & Contract) | Nguồn / Ghi chú | Kết quả (Newman) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-FR08-35** | Kiểm tra Schema phản hồi Checkout thành công | Exact schema match | User login; giỏ có SP (`200000`) | Body hợp lệ chuẩn | HTTP `200 OK`, `Content-Type: application/json`; Body chứa đúng 2 khóa: `message` (`"Checkout successful"`) và `orderId` (`integer > 0`). | AI-Fixed `[Spec Gap SG-01]` | ✅ **PASS** |
| **TC-FR08-36** | Kiểm tra Schema chi tiết đơn hàng qua `GET /api/orders/:id` | Persisted order schema | Vừa checkout thành công đơn `orderId` | `GET /api/orders/<orderId>` | HTTP `200 OK`, `Content-Type: application/json`; chứa đủ 6 trường: `id` (int), `user_id` (int), `total_amount` (number = `200000`), `status` (`"pending"`), `shipping_address` (string), `created_at` (string timestamp). | AI-Fixed `[Spec Gap SG-02]` | ✅ **PASS** |
| **TC-FR08-37a** | Kiểm tra Schema lỗi khi gửi body rỗng `{}` | Empty body error schema | User login; giỏ có SP | Body `{}` | HTTP `400 Bad Request`, `Content-Type: application/json`; chứa `error`/`message` (string), không rò rỉ stack trace. | AI-Fixed *(tách từ TC-37)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR08-37b** | Kiểm tra Schema lỗi khi gửi JSON sai cú pháp | Malformed JSON schema | User login; giỏ có SP | Raw body: `{"shipping_address":` | HTTP `400 Bad Request`, không `500`, không rò rỉ stack trace. | AI-Fixed *(tách từ TC-37)* | ❌ **FAIL** (HTTP 400, lộ stack trace) |
| **TC-FR08-38** | Kiểm tra Schema lỗi `401 Unauthorized` | Auth error schema | Không gửi header `Authorization` | Body hợp lệ | HTTP `401`, `Content-Type: application/json`; chứa `error`/`message`, không tạo đơn, không lộ thông tin nội bộ. | AI-Valid | ✅ **PASS** |

---

# PHẦN 3: FR-17 — Quản lý Mã Giảm Giá / Coupon CRUD — 50 Kịch Bản

## 3.1 Tóm tắt Đặc tả & Phân vùng Tham số (Đã chuẩn hóa)
- **Endpoints (Đều yêu cầu `Authorization: Bearer <admin_token>`, `role = 'admin'`, `X-Student-Id: 23120073`):**
  1. `GET /api/coupons`
  2. `POST /api/admin/coupons`
  3. `DELETE /api/admin/coupons/:id`
- **Schema thực tế ghi nhận `[Spec Gap SG-03]`:**
  - `POST /api/admin/coupons` (`200 OK`): `{"message": "Coupon created", "id": <integer>}`
  - `DELETE /api/admin/coupons/:id` (`200 OK`): `{"message": "Coupon deleted"}`

## 3.2 Danh sách 50 Kịch bản Chính thức (FR-17)

### A. Phân vùng tương đương & Giá trị biên (26 kịch bản)

| ID | Tên kịch bản | Endpoint & Tham số | Điều kiện tiên quyết | Request Input | Kết quả mong đợi | Nguồn / Ghi chú | Kết quả (Newman) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-FR17-01** | Tạo mã giảm giá `percent` hợp lệ chuẩn | `POST` (`type = percent`) | Admin login; mã `SALE2026` chưa tồn tại | `{"code":"SALE2026","type":"percent","discount_value":15,"min_order_amount":200000,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `200`/`201`; tạo mã thành công. | AI-Valid | ✅ **PASS** |
| **TC-FR17-02** | Tạo mã giảm giá `fixed` hợp lệ chuẩn | `POST` (`type = fixed`) | Admin login; mã `FIX50K` chưa tồn tại | `{"code":"FIX50K","type":"fixed","discount_value":50000,"min_order_amount":300000,"expired_at":"2099-12-31","max_uses_per_user":2}` | HTTP `200`/`201`; tạo mã cố định thành công. | AI-Valid | ✅ **PASS** |
| **TC-FR17-03a** | `code` rỗng (`""`) | `code`: Không hợp lệ (Empty) | Admin login | `{"code":"","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; báo `code` bắt buộc không được rỗng. | AI-Fixed *(tách từ TC-03)* | ❌ **FAIL** (HTTP 500) |
| **TC-FR17-03b** | `code` chỉ chứa khoảng trắng (`"   "`) | `code`: Không hợp lệ (Whitespace) | Admin login | `{"code":"   ","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; từ chối `code` chỉ có khoảng trắng. | AI-Fixed *(tách từ TC-03)* | ❌ **FAIL** (HTTP 500) |
| **TC-FR17-04** | Thiếu trường `code` | `code`: Không hợp lệ (Missing) | Admin login | Body bỏ trường `code`, các trường khác hợp lệ | HTTP `400 Bad Request`; báo thiếu trường `code`. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-05** | `type` nằm ngoài enum (`"voucher"`) | `type`: Không hợp lệ (Invalid enum) | Admin login | `{"code":"BADTYPE","type":"voucher","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; chỉ chấp nhận `"percent"` hoặc `"fixed"`. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-06a** | `type` là `null` | `type`: Không hợp lệ (`null`) | Admin login | `{"code":"NULLTYPE","type":null,"discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; từ chối `type = null`. | AI-Fixed *(tách từ TC-06)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-06b** | Thiếu trường `type` | `type`: Không hợp lệ (Missing) | Admin login | Body bỏ trường `type`, các trường khác hợp lệ | HTTP `400 Bad Request`; báo thiếu trường `type`. | AI-Fixed *(tách từ TC-06)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-07** | `discount_value` ở biên dưới số nguyên dương (`1`) | `discount_value`: Biên hợp lệ (`> 0`) | Admin login | `{"code":"MINVAL1","type":"percent","discount_value":1,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `200`/`201`; chấp nhận `discount_value = 1`. | AI-Valid | ✅ **PASS** |
| **TC-FR17-08** | `discount_value = 0` (ngay dưới biên `> 0`) | `discount_value`: Biên không hợp lệ (`= 0`) | Admin login | `{"code":"ZERO_VAL","type":"fixed","discount_value":0,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; `discount_value` phải là số dương (`> 0`). | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-09** | `discount_value` là số âm (`-15`) | `discount_value`: Không hợp lệ (`< 0`) | Admin login | `{"code":"NEG_VAL","type":"percent","discount_value":-15,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; từ chối giá trị âm. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-10** | `discount_value = 100` với `type = "percent"` | `discount_value`: Biên trên `percent` (`= 100`) | Admin login | `{"code":"FREE100","type":"percent","discount_value":100,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `200`/`201`; giảm 100% hợp lệ (suy từ công thức FR-09). | AI-Valid | ✅ **PASS** |
| **TC-FR17-11** | `discount_value = 101` với `type = "percent"` | `discount_value`: Vượt biên `percent` (`> 100`) | Admin login | `{"code":"OVER100","type":"percent","discount_value":101,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; không vượt quá 100% (tránh `final_amount` âm). | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-12** | `discount_value` sai kiểu dữ liệu (chuỗi `"muoi"`) | `discount_value`: Sai kiểu (String) | Admin login | `{"code":"STRVAL","type":"fixed","discount_value":"muoi","min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; không crash `500`. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-13** | `min_order_amount = 0` (biên dưới hợp lệ `>= 0`) | `min_order_amount`: Biên hợp lệ (`= 0`) | Admin login | `{"code":"MINZERO","type":"fixed","discount_value":10000,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `200`/`201`; chấp nhận đơn tối thiểu bằng `0`. | AI-Valid | ✅ **PASS** |
| **TC-FR17-14** | `min_order_amount = -1` (ngay dưới biên `>= 0`) | `min_order_amount`: Không hợp lệ (`< 0`) | Admin login | `{"code":"MINNEG","type":"fixed","discount_value":10000,"min_order_amount":-1,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; `min_order_amount` phải `>= 0`. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-15a** | `max_uses_per_user = 0` (ngay dưới biên `>= 1`) | `max_uses_per_user`: Biên không hợp lệ (`= 0`) | Admin login | `{"code":"USEZERO","type":"percent","discount_value":10,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":0}` | HTTP `400 Bad Request`; `max_uses_per_user` phải `>= 1`. | AI-Fixed *(tách từ TC-15)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-15b** | `max_uses_per_user = -1` (số âm) | `max_uses_per_user`: Không hợp lệ (`< 0`) | Admin login | `{"code":"USENEG","type":"percent","discount_value":10,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":-1}` | HTTP `400 Bad Request`; từ chối số lượt âm. | AI-Fixed *(tách từ TC-15)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-16** | `max_uses_per_user` là số thập phân (`1.5`) | `max_uses_per_user`: Không hợp lệ (Float) | Admin login | `{"code":"USEFLOAT","type":"percent","discount_value":10,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1.5}` | HTTP `400 Bad Request`; số lượt phải là số nguyên `>= 1`. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-17a** | `expired_at` sai định dạng ngày (`"31-12-2099"`) | `expired_at`: Không hợp lệ (`DD-MM-YYYY`) | Admin login | `{"code":"BADDATE1","type":"percent","discount_value":10,"min_order_amount":0,"expired_at":"31-12-2099","max_uses_per_user":1}` | HTTP `400 Bad Request`; yêu cầu định dạng chuẩn `YYYY-MM-DD`. | AI-Fixed *(tách từ TC-17)* `[Assumption]` | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-17b** | `expired_at` là chuỗi không phải ngày (`"invalid-date"`) | `expired_at`: Không hợp lệ (Non-date) | Admin login | `{"code":"BADDATE2","type":"percent","discount_value":10,"min_order_amount":0,"expired_at":"invalid-date","max_uses_per_user":1}` | HTTP `400 Bad Request`; từ chối chuỗi ngày không hợp lệ. | AI-Fixed *(tách từ TC-17)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-18a** | `expired_at` ngày không tồn tại trên lịch (`"2025-02-30"`) | `expired_at`: Không hợp lệ (Invalid calendar) | Admin login | `{"code":"FEB30","type":"percent","discount_value":10,"min_order_amount":0,"expired_at":"2025-02-30","max_uses_per_user":1}` | HTTP `400 Bad Request`; từ chối ngày không tồn tại. | AI-Fixed *(tách từ TC-18)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-18b** | `expired_at` rỗng (`""`) | `expired_at`: Không hợp lệ (Empty) | Admin login | `{"code":"EMPTYDATE","type":"percent","discount_value":10,"min_order_amount":0,"expired_at":"","max_uses_per_user":1}` | HTTP `400 Bad Request`; báo `expired_at` bắt buộc. | AI-Fixed *(tách từ TC-18)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-19** | Xóa mã giảm giá với `:id` không tồn tại (`999999`) | `DELETE` (`id` Not Found) | Admin login | `DELETE /api/admin/coupons/999999` | HTTP `404 Not Found`; báo không tìm thấy mã giảm giá. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-20a** | Xóa mã giảm giá với `:id` không phải số (`abc`) | `DELETE` (`id` Wrong type) | Admin login; ghi nhận số mã hiện có `N` | Bước 1: `DELETE /api/admin/coupons/abc`. Bước 2: `GET /api/coupons` | Bước 1: `4xx` (không `5xx`). Bước 2: Tổng số mã giữ nguyên = `N`. | AI-Fixed *(tách từ TC-20)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-20b** | Xóa mã giảm giá với `:id` âm (`-5`) | `DELETE` (`id` Negative) | Admin login; ghi nhận số mã hiện có `N` | Bước 1: `DELETE /api/admin/coupons/-5`. Bước 2: `GET /api/coupons` | Bước 1: `4xx` (không `5xx`). Bước 2: Tổng số mã giữ nguyên = `N`. | AI-Fixed *(tách từ TC-20)* | ❌ **FAIL** (HTTP 200) |

### B. Chuyển đổi trạng thái (8 kịch bản)

| ID | Tên kịch bản | Chuyển đổi trạng thái | Điều kiện tiên quyết | Hành động / Input | Kết quả mong đợi | Nguồn / Ghi chú | Kết quả (Newman) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-FR17-21** | Tạo mới mã và kiểm tra xuất hiện trong danh sách | `Not Exists` → `Active` → `Visible` | Admin login; `LIFE01` chưa tồn tại | Bước 1: `POST /api/admin/coupons` tạo `LIFE01`. Bước 2: `GET /api/coupons` | Bước 1: `200`/`201`. Bước 2: `LIFE01` xuất hiện với đủ thông số đã tạo. | AI-Valid | ✅ **PASS** |
| **TC-FR17-22** | Chặn tạo trùng `code` khi mã đang `Active` | `Active` → `Active` (Reject Duplicate) | Mã seed `SAVE10` đang tồn tại | `POST /api/admin/coupons` với `"code":"SAVE10"` | HTTP `400`/`409 Conflict`; không tạo bản ghi trùng. | AI-Valid | ❌ **FAIL** (HTTP 500) |
| **TC-FR17-23** | Chặn tạo trùng `code` khác chữ hoa/thường (`save10`) | `Active` → `Active` (Case-insensitive) | Mã seed `SAVE10` đang tồn tại | `POST /api/admin/coupons` với `"code":"save10"` | HTTP `400`/`409 Conflict`; kiểm tra nhất quán với `apply-coupon`. | AI-Fixed `[Assumption]` | ❌ **FAIL** (HTTP 500) |
| **TC-FR17-24** | Xóa mã đang `Active` và xác nhận biến mất khỏi danh sách | `Active` → `Deleted` → `Not Visible` | Admin vừa tạo `DEL01` (`id = Y`) | Bước 1: `DELETE /api/admin/coupons/Y`. Bước 2: `GET /api/coupons` | Bước 1: `200 OK`. Bước 2: `DEL01` (`id = Y`) không còn trong danh sách. | AI-Valid | ✅ **PASS** |
| **TC-FR17-25** | Xóa lặp cùng một mã đã bị xóa (Double Delete) | `Deleted` → `Deleted` (404) | Mã `id = Y` đã bị xóa ở bước trước | Gọi lại `DELETE /api/admin/coupons/Y` lần 2 | HTTP `404 Not Found`; báo mã không tồn tại. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-26** | Mã sau khi bị xóa không còn áp dụng được tại `POST /api/apply-coupon` | `Deleted` → Unusable (C1) | Mã `DEL01` (`min_order_amount = 100000`) đã bị xóa; có token User (`id = 2`) | Gọi `POST /api/apply-coupon` kèm `<user_token>`, body `{"code":"DEL01","total_amount":500000,"user_id":2}` | HTTP `404` (hoặc `400`) với thông điệp "mã giảm giá không tồn tại hoặc đã bị vô hiệu hóa" (cô lập đúng điều kiện C1). | AI-Fixed *(từ INCOMPLETE)* | ✅ **PASS** |
| **TC-FR17-27** | Tái tạo mã cùng `code` sau khi mã cũ đã bị xóa | `Deleted` → `Active` (Re-create) | Mã `DEL01` đã bị xóa hoàn toàn | `POST /api/admin/coupons` tạo lại `"code":"DEL01"` hợp lệ | HTTP `200`/`201`; tạo thành công mã mới. | AI-Valid | ✅ **PASS** |
| **EXT-FR17-06** | Xóa một mã không ảnh hưởng đến các mã khác | `Active` → `Deleted` (Isolation) | Admin tạo `ISO-A` (`id = A`) và `ISO-B` (`id = B`) | Bước 1: `DELETE /api/admin/coupons/A`. Bước 2: `GET /api/coupons` | `ISO-A` biến mất; `ISO-B` và toàn bộ các mã seed còn nguyên vẹn đủ trường. | **Human-Ext (#5)** | ✅ **PASS** |

### C. Bảo mật — SEC-02, SEC-03, SEC-04, SEC-05, SEC-06 (11 kịch bản)

| ID | Tên kịch bản | Mã bảo mật | Điều kiện tiên quyết | Request / Các bước kiểm chứng | Kết quả mong đợi | Nguồn / Ghi chú | Kết quả (Newman) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-FR17-28** | Truy cập `GET /api/coupons` không có JWT Token | **SEC-02** | Không gửi header `Authorization` | `GET /api/coupons` | HTTP `401 Unauthorized`; không lộ danh sách mã. | AI-Valid | ✅ **PASS** |
| **TC-FR17-29a** | Gọi `POST /api/admin/coupons` không có JWT Token | **SEC-02** | Không gửi header `Authorization`; có Admin token kiểm chứng | Bước 1: `POST /api/admin/coupons` (`code: "NOAUTH"`). Bước 2: Admin gọi `GET /api/coupons` | Bước 1: `401 Unauthorized`. Bước 2: `NOAUTH` không được tạo. | AI-Fixed *(tách từ TC-29)* | ✅ **PASS** |
| **TC-FR17-29b** | Gọi `DELETE /api/admin/coupons/1` không có JWT Token | **SEC-02** | Không gửi header `Authorization`; mã `id = 1` (`SAVE10`) tồn tại | Bước 1: `DELETE /api/admin/coupons/1`. Bước 2: Admin gọi `GET /api/coupons` | Bước 1: `401 Unauthorized`. Bước 2: mã `id = 1` vẫn còn nguyên. | AI-Fixed *(tách từ TC-29)* | ✅ **PASS** |
| **TC-FR17-30** | Leo thang đặc quyền: User thường gọi `GET /api/coupons` | **SEC-03** | Đăng nhập bằng tài khoản `role = 'user'` (`test@eshop.com`) | `GET /api/coupons` kèm `<user_token>` | HTTP `403 Forbidden`; chỉ `role = 'admin'` mới được truy cập. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-31** | Leo thang đặc quyền: User thường gọi `POST /api/admin/coupons` | **SEC-03** | Đăng nhập bằng `role = 'user'` | `POST /api/admin/coupons` kèm `<user_token>` và payload tạo mã giảm 99% | HTTP `403 Forbidden`; chặn tạo mã trái phép. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-32** | Leo thang đặc quyền: User thường gọi `DELETE /api/admin/coupons/1` | **SEC-03** | Đăng nhập bằng `role = 'user'`; mã seed `id = 1` tồn tại | Bước 1: `DELETE /api/admin/coupons/1` kèm `<user_token>`. Bước 2: Admin gọi `GET /api/coupons` | Bước 1: `403 Forbidden`. Bước 2: mã `id = 1` vẫn còn nguyên vẹn. | AI-Valid | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-33** | Gọi `POST /api/admin/coupons` với JWT bị sửa claim `role: "admin"` | **SEC-02, SEC-03** | Sửa payload JWT user thường thành `role: "admin"`, giữ nguyên chữ ký cũ | `POST /api/admin/coupons` kèm JWT đã chỉnh sửa | HTTP `401`/`403`; xác thực chữ ký thất bại. | AI-Valid | ✅ **PASS** |
| **TC-FR17-34a** | SQL Injection trong trường `code` của `POST /api/admin/coupons` | **SEC-05** | Admin login | Bước 1: `POST` với `"code":"SQLI'; DROP TABLE coupons;--"`. Bước 2: `GET /api/coupons` | Không `500`, không thực thi SQL; Bước 2 xác nhận bảng `coupons` và các mã seed còn nguyên. | AI-Fixed *(tách từ TC-34)* | ✅ **PASS** |
| **TC-FR17-34b** | SQL Injection trong path `:id` của `DELETE /api/admin/coupons/:id` | **SEC-05** | Admin login; ghi nhận số mã hiện có `N` | Bước 1: `DELETE /api/admin/coupons/1%20OR%201=1` (URL-encoded). Bước 2: `GET /api/coupons` | Không `500`, không xóa hàng loạt; Bước 2 xác nhận toàn bộ các mã seed vẫn còn nguyên. | AI-Fixed *(tách từ TC-34)* | ✅ **PASS** |
| **TC-FR17-35** | Lưu trữ payload XSS trong `code` ở tầng API | **SEC-04** | Admin login | Bước 1: `POST /api/admin/coupons` với `"code":"<script>alert(1)</script>"`. Bước 2: `GET /api/coupons` | Response có `Content-Type: application/json`, không `500`; ghi nhận chuỗi lưu. *(Phần không thực thi JS khi hiển thị thuộc GUI Test trang Admin Coupons)*. | AI-Fixed *(từ INCOMPLETE)* | ✅ **PASS** |
| **EXT-FR17-02** | Mass Assignment khi tạo coupon (`id: 1`, `is_active: 0`) | **SEC-06** | Admin login; mã seed `SAVE10` có `id = 1` | Bước 1: tạo `MASS01` kèm `"id":1,"is_active":0,"used_count":-100`. Bước 2: `GET /api/coupons` | Các trường không hợp lệ bị bỏ qua; `SAVE10` (`id = 1`) không bị ghi đè/vô hiệu hóa; `MASS01` có `id` mới. | **Human-Ext (#4)** | ✅ **PASS** |

### D. Kiểm tra cấu trúc phản hồi — Schema Validation (5 kịch bản)

| ID | Tên kịch bản | Mục tiêu kiểm tra | Điều kiện tiên quyết | Request Input | Kết quả mong đợi (Schema & Contract) | Nguồn / Ghi chú | Kết quả (Newman) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-FR17-36** | Kiểm tra Schema danh sách trả về của `GET /api/coupons` | Array & Item schema | Admin login; có các mã seed | `GET /api/coupons` | HTTP `200 OK`, `Content-Type: application/json`; Body là JSON Array; mỗi phần tử có đủ trường đúng kiểu: `id` (int), `code` (string), `type` (`"percent"|"fixed"`), `discount_value` (number), `min_order_amount` (number), `expired_at` (string), `max_uses_per_user` (int), `is_active` (int). | AI-Valid | ✅ **PASS** |
| **TC-FR17-37** | Kiểm tra Schema phản hồi tạo mã thành công (`POST /api/admin/coupons`) | Create response schema | Admin login | Body hợp lệ chuẩn | HTTP `200 OK`, `Content-Type: application/json`; Body chứa đúng 2 khóa: `message` (`"Coupon created"`) và `id` (`integer > 0`). | AI-Fixed `[Spec Gap SG-03]` | ✅ **PASS** |
| **TC-FR17-38** | Kiểm tra Schema phản hồi xóa mã thành công (`DELETE /api/admin/coupons/:id`) | Delete response schema | Admin login; có mã test `id = Z` | `DELETE /api/admin/coupons/Z` | HTTP `200 OK`, `Content-Type: application/json`; Body chứa `message` (`"Coupon deleted"`). | AI-Valid | ✅ **PASS** |
| **TC-FR17-39a** | Kiểm tra Schema lỗi khi gửi body rỗng `{}` | Empty body error schema | Admin login | `POST /api/admin/coupons` với `{}` | HTTP `400 Bad Request`, `Content-Type: application/json`; chứa `error`/`message` (string), không rò rỉ stack trace. | AI-Fixed *(tách từ TC-39)* | ❌ **FAIL** (HTTP 200) |
| **TC-FR17-39b** | Kiểm tra Schema lỗi khi gửi JSON sai cú pháp | Malformed JSON schema | Admin login | `POST /api/admin/coupons` với raw `{"code":"BROKEN",` | HTTP `400 Bad Request`, không `500`, không rò rỉ stack trace. | AI-Fixed *(tách từ TC-39)* | ❌ **FAIL** (HTTP 400, lộ stack trace) |

---

# PHẦN 4: BẰNG CHỨNG THỰC THI POSTMAN, NEWMAN & CI/CD

## 4.1 Các Tính Năng Postman Đã Sử Dụng (Mục 6)
- **Workspace & Collections:** Tổ chức thành 3 Collection chuyên biệt (`eshop_api_tests_23120073`, `eshop_ci_regression_23120073`, `eshop_fr01_datadriven`) chia theo thư mục `Setup / FR-01 / FR-08 / FR-17`.
- **Environments & Variables:** Dùng Environment `EShop Local (localhost:3000) — 23120073` quản lý `baseUrl`, `studentId`, tài khoản seed, `jwtSecret`, và các biến động (`adminToken`, `userToken`, `userBToken`, `runId`, `orderId`, `couponId`).
- **Collection-level Pre-request Script & Test Script:** Tự động gắn header `X-Student-Id: 23120073` vào mọi request, sinh `runId` duy nhất, tạo JWT hết hạn bằng `CryptoJS.HmacSHA256` cho `TC-FR08-26`, và kiểm tra thời gian phản hồi `< 2000ms`.
- **Collection Runner & Data-Driven Testing:** Chạy lặp tự động với file dữ liệu `postman/fr01_password_bva_data.csv` (7 iterations).
- **Newman CLI & `newman-reporter-htmlextra`:** Xuất báo cáo HTML chi tiết ([newman_report_23120073.html](./reports/newman_report_23120073.html) & [newman_datadriven_23120073.html](./reports/newman_datadriven_23120073.html)).

## 4.2 Bằng Chứng Anti-AI-Cheat (Postman Console & Newman Localhost)

### 1) Postman Collection Runner & Console (`X-Student-Id: 23120073`)
![Postman Console X-Student-Id 23120073](./Screenshots/postman_console_x_student_id.png)

### 2) Báo Cáo Newman HTML trên `http://localhost:3000`
![Newman HTML Report Localhost](./Screenshots/newman_html_report_localhost.png)

## 4.3 Kết Quả Tích Hợp CI/CD (GitHub Actions)
- **Báo cáo CI/CD chi tiết:** [cicd_report.md](./cicd_report.md)
- **Workflow:** [`.github/workflows/api-tests.yml`](../.github/workflows/api-tests.yml)
- **Run #1 — All Passing (✅):** Commit [`804fba8`](https://github.com/phuocnguyennam/hw05/commit/804fba8) · [Actions Run `47624340558`](https://github.com/phuocnguyennam/hw05/actions/runs/47624340558)
- **Run #2 — 1 Test Case Failing (❌ `TC-FR01-35`):** Commit [`d30fe8e`](https://github.com/phuocnguyennam/hw05/commit/d30fe8e) · [Actions Run `47624667608`](https://github.com/phuocnguyennam/hw05/actions/runs/47624667608)
- **Commit khôi phục (Revert):** [`5b20e7d`](https://github.com/phuocnguyennam/hw05/commit/5b20e7d)

### Run #1 — All API Test Cases Passing (✅)
![CI Run 1 - All Passing](./Screenshots/ci_run1_pass.png)

### Run #2 — One Test Case Failing (❌)
![CI Run 2 - One Failing](./Screenshots/ci_run2_fail.png)
