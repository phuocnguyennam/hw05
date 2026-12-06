# Bộ Kịch Bản Kiểm Thử API (API Test Cases) — EShop SUT

- **Cơ sở thiết kế:** `api_specification.md` & `README.md` (System Requirements Specification — EShop v2.0)
- **Base URL:** `http://localhost:3000`
- **Phạm vi API:**
  1. **FR-01:** Đăng ký tài khoản (`POST /api/register`) — **38 kịch bản**
  2. **FR-08:** Thanh toán / Checkout (`POST /api/checkout`) — **38 kịch bản**
  3. **FR-17:** Quản lý Mã Giảm Giá / Coupon CRUD (`GET /api/coupons`, `POST /api/admin/coupons`, `DELETE /api/admin/coupons/:id`) — **39 kịch bản**
- **Tổng cộng:** **115 kịch bản kiểm thử** (đạt mục tiêu ≥ 35 kịch bản / API).
- **4 trụ cột bao phủ trên mỗi API:**
  1. **Phân vùng tương đương & Giá trị biên (Domain Partitions & BVA)** trên mọi tham số đầu vào.
  2. **Chuyển đổi trạng thái (State Transitions)** theo vòng đời tài nguyên của từng API.
  3. **Bảo mật (Security — SEC-01 đến SEC-07):** Plaintext password, JWT Auth, RBAC / Role Escalation, XSS, SQL Injection, IDOR, Mass Assignment, Price Tampering.
  4. **Kiểm tra cấu trúc phản hồi (Response Schema Validation):** HTTP Status Code, `Content-Type`, đúng cấu trúc JSON theo đặc tả, kiểu dữ liệu và không rò rỉ dữ liệu nhạy cảm / stack trace.

---

## Bảng Tổng Hợp Phân Bổ Kịch Bản

| Nhóm API | Endpoint(s) | Domain Partitions & BVA | State Transitions | Security (SEC-01–07) | Schema Validation | Tổng cộng |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **FR-01** | `POST /api/register` | 20 | 6 | 8 | 4 | **38** |
| **FR-08** | `POST /api/checkout` | 16 | 7 | 11 | 4 | **38** |
| **FR-17** | `GET /api/coupons`, `POST /api/admin/coupons`, `DELETE /api/admin/coupons/:id` | 20 | 7 | 8 | 4 | **39** |
| **Tổng** | **5 Endpoints** | **56** | **20** | **27** | **12** | **115** |

---

## Kết quả Audit (Human Review) — Gán nhãn VALID / INVALID / INCOMPLETE

> Mỗi test case trong 3 phần bên dưới đã được bổ sung 2 cột **Nhãn Audit** và **Giải thích (ISTQB EP)**. Bản gốc do AI sinh ra được giữ lại để đối chiếu trong AI Audit Report.

**Tiêu chí gán nhãn (dựa trên kỹ thuật Phân vùng tương đương — ISTQB CTFL v4.0, mục 4.2.1):**

| Nhãn | Tiêu chí |
| :--- | :--- |
| ✅ **VALID** | TC chọn đúng 1 giá trị đại diện của 1 phân vùng (hợp lệ hoặc không hợp lệ), các tham số còn lại thuộc phân vùng hợp lệ; tiền điều kiện thực thi được; kết quả mong đợi truy vết được về `api_specification.md`/SRS và xác định (deterministic). |
| ⚠️ **INCOMPLETE** | Hướng kiểm thử đúng nhưng còn thiếu: gộp nhiều phân vùng không hợp lệ trong 1 TC (nguy cơ che lỗi — fault masking), tên TC hứa nhiều phân vùng hơn dữ liệu thực có, thiếu bước kiểm chứng (verification step), oracle có "hoặc" không xác định, oracle dựa trên giả định chưa được đặc tả xác nhận, hoặc tiền điều kiện chưa thực thi được. |
| ❌ **INVALID** | TC sai về bản chất: phân loại sai phân vùng (trùng phân vùng đã có), dựa trên ràng buộc AI tự bịa không có trong đặc tả, oracle chấp nhận hành vi vi phạm đặc tả, hoặc thiết kế khiến TC không thể phát hiện lỗi mà nó nhắm tới. |

**Thống kê:**

| API | VALID | INVALID | INCOMPLETE | Tổng |
| :--- | :---: | :---: | :---: | :---: |
| FR-01 `POST /api/register` | 27 | 3 | 8 | 38 |
| FR-08 `POST /api/checkout` | 21 | 2 | 15 | 38 |
| FR-17 Coupon CRUD | 26 | 0 | 13 | 39 |
| **Tổng** | 74 | 5 | 36 | 115 |

**Các lỗi hệ thống (pattern) của AI phát hiện qua audit:**
1. **Gộp nhiều phân vùng không hợp lệ trong 1 TC** ("A hoặc B") — trái nguyên tắc ISTQB, gây che lỗi.
2. **Bịa ràng buộc không có trong đặc tả** (độ dài `name` 255, `shipping_address` 500, cấm ký tự đặc biệt ngoài tập như `#`, `code` chỉ gồm chữ/số/gạch ngang...).
3. **Oracle không xác định / quá lỏng** ("`400` hoặc cắt chuỗi", "`message` và/hoặc `id`") → TC không thể fail.
4. **Thiếu bước kiểm chứng trạng thái lưu trữ** cho các TC price tampering / mass assignment / IDOR.
5. **Kiểm thử SEC-04 (XSS) ở tầng API** trong khi yêu cầu nằm ở tầng hiển thị UI.
6. **Schema "đoán"** cho các response mà đặc tả không định nghĩa (Spec Gap) thay vì ghi nhận gap.

---

# PHẦN 1: FR-01 — Đăng ký tài khoản (`POST /api/register`)

## 1.1 Tóm tắt Đặc tả & Ràng buộc Tham số
- **Endpoint:** `POST /api/register`
- **Header:** `Content-Type: application/json`
- **Body mẫu:**
  ```json
  {
    "name": "Nguyen Van A",
    "email": "test@domain.com",
    "password": "Password123!"
  }
  ```
- **Phản hồi thành công theo đặc tả (`200 OK`):**
  ```json
  {
    "message": "User registered successfully",
    "id": 1
  }
  ```
- **Phân vùng tương đương (Equivalence Partitions) cho từng tham số:**
  - `name`:
    - Hợp lệ: Chuỗi không rỗng, có ký tự chữ cái (ASCII hoặc tiếng Việt có dấu), độ dài 1–255.
    - Không hợp lệ: Thiếu trường, `null`, chuỗi rỗng `""`, chỉ khoảng trắng `"   "`, vượt giới hạn độ dài (>255), sai kiểu dữ liệu (số, mảng, object).
  - `email`:
    - Hợp lệ: Đúng định dạng `user@domain.com` (gồm cả subdomain, dấu `+`, `.`), duy nhất trong hệ thống.
    - Không hợp lệ: Thiếu trường, `null`, rỗng `""`, thiếu `@`, thiếu domain, thiếu TLD (`user@domain`), chứa khoảng trắng, nhiều `@`, email đã tồn tại trong CSDL, sai kiểu dữ liệu.
  - `password`:
    - Hợp lệ: Tối thiểu 8 ký tự, có ≥ 1 chữ hoa (`A-Z`), ≥ 1 chữ thường (`a-z`), ≥ 1 chữ số (`0-9`), ≥ 1 ký tự đặc biệt thuộc tập (`@`, `$`, `!`, `%`, `*`, `?`, `&`).
    - Không hợp lệ: Thiếu trường, `null`, rỗng `""`, độ dài 7 ký tự (dưới biên), thiếu chữ hoa, thiếu chữ thường, thiếu chữ số, thiếu ký tự đặc biệt, dùng ký tự đặc biệt ngoài tập quy định, sai kiểu dữ liệu.

- **Sơ đồ chuyển đổi trạng thái (FR-01 Account Lifecycle):**
  `Unregistered` --(`POST /api/register` hợp lệ)--> `Registered` --(`POST /api/login` hợp lệ)--> `Authenticated`
  `Registered` --(`POST /api/register` trùng email)--> `Registered` *(Từ chối 400/409)*
  `Registered` --(`DELETE /api/admin/users/:id`)--> `Deleted` --(`POST /api/register` lại cùng email)--> `Registered` *(ID mới)*

## 1.2 Danh sách 38 Kịch bản Kiểm thử (FR-01)

### A. Phân vùng tương đương & Giá trị biên (Domain Partitions & BVA — 20 kịch bản)

| ID | Tên kịch bản | Tham số & Phân vùng | Điều kiện tiên quyết | Request Body / Input | Kết quả mong đợi | Nhãn Audit | Giải thích (ISTQB EP) |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **TC-FR01-01** | Đăng ký thành công với dữ liệu hợp lệ chuẩn | `name`, `email`, `password`: Hợp lệ (Nominal) | Email `nguyenvana@domain.com` chưa tồn tại | `{"name":"Nguyen Van A","email":"nguyenvana@domain.com","password":"Password123!"}` | HTTP `200 OK`; trả về `{"message":"User registered successfully","id":<int>}`. | ✅ **VALID** | Đại diện phân vùng hợp lệ (nominal) cho cả 3 tham số; oracle khớp đúng đặc tả 1.1 (`200` + `message` + `id`). |
| **TC-FR01-02** | `name` độ dài biên dưới (1 ký tự) | `name`: Biên hợp lệ (`len = 1`) | Email chưa tồn tại | `{"name":"A","email":"minname@domain.com","password":"Password123!"}` | HTTP `200 OK`; tài khoản được tạo thành công với `name = "A"`. | ✅ **VALID** | `name` 1 ký tự thuộc phân vùng hợp lệ "chuỗi không rỗng". Lưu ý: biên 1–255 là do AI tự suy ra, FR-01 không quy định độ dài `name` → cần ghi rõ là giả định. |
| **TC-FR01-03** | `name` chứa ký tự tiếng Việt có dấu | `name`: Hợp lệ (Unicode UTF-8) | Email chưa tồn tại | `{"name":"Nguyễn Văn Ánh Dương","email":"vnname@domain.com","password":"Password123!"}` | HTTP `200 OK`; lưu trữ nguyên vẹn ký tự tiếng Việt, không lỗi font. | ✅ **VALID** | Phân vùng hợp lệ Unicode (quan trọng với SUT tiếng Việt). Oracle kiểm chứng được qua `GET /api/users/me` sau khi login. |
| **TC-FR01-04** | `name` rỗng (`""`) | `name`: Không hợp lệ (Rỗng) | Email chưa tồn tại | `{"name":"","email":"emptyname@domain.com","password":"Password123!"}` | HTTP `400 Bad Request`; thông báo lỗi `name` bắt buộc, không tạo user. | ✅ **VALID** | Phân vùng không hợp lệ "rỗng"; đúng nguyên tắc ISTQB: chỉ 1 giá trị invalid, các tham số còn lại hợp lệ. FR-01 bắt buộc Họ Tên. |
| **TC-FR01-05** | `name` chỉ gồm khoảng trắng | `name`: Không hợp lệ (Whitespace only) | Email chưa tồn tại | `{"name":"     ","email":"spacename@domain.com","password":"Password123!"}` | HTTP `400 Bad Request`; từ chối `name` chỉ có khoảng trắng. | ✅ **VALID** | Phân vùng không hợp lệ "chỉ khoảng trắng" — tách biệt với rỗng vì chỉ bị phát hiện khi server có `trim()`. |
| **TC-FR01-06** | Thiếu trường `name` | `name`: Không hợp lệ (Missing field) | Email chưa tồn tại | `{"email":"noname@domain.com","password":"Password123!"}` | HTTP `400 Bad Request`; báo thiếu trường `name`. | ✅ **VALID** | Phân vùng "thiếu trường" (`undefined`) khác "rỗng" (`""`) ở tầng API; 1 invalid / 1 TC. |
| **TC-FR01-07** | `name` sai kiểu dữ liệu (number) & quá dài (>255 ký tự) | `name`: Không hợp lệ (Wrong type / Over max) | Email chưa tồn tại | `{"name":123456,"email":"intname@domain.com","password":"Password123!"}` (hoặc chuỗi 256 ký tự `"a"*256`) | HTTP `400 Bad Request`; từ chối dữ liệu sai kiểu / vượt độ dài. | ❌ **INVALID** | (1) Gộp 2 phân vùng không hợp lệ (sai kiểu number + vượt độ dài) trong 1 TC → vi phạm nguyên tắc EP "mỗi phân vùng invalid test riêng", gây che lỗi (fault masking). (2) Giới hạn 255 ký tự cho `name` KHÔNG có trong FR-01/đặc tả (AI mượn từ FR-15 tên sản phẩm). → Sửa: TC-07a `"name":123456` → `400`; TC-07b (độ dài) chỉ giữ lại khi được xác nhận yêu cầu, gắn nhãn Assumption. |
| **TC-FR01-08** | `email` hợp lệ có dấu `+` và subdomain | `email`: Hợp lệ (Valid complex format) | Email chưa tồn tại | `{"name":"User Plus","email":"user.test+01@sub.domain.com","password":"Password123!"}` | HTTP `200 OK`; đăng ký thành công. | ✅ **VALID** | Phân vùng hợp lệ dạng phức (`+`, `.`, subdomain) theo RFC 5322, vẫn đúng mẫu `user@domain.com`. |
| **TC-FR01-09** | `email` thiếu ký tự `@` | `email`: Không hợp lệ (No `@`) | Không có | `{"name":"User A","email":"testdomain.com","password":"Password123!"}` | HTTP `400 Bad Request`; báo lỗi định dạng email không hợp lệ. | ✅ **VALID** | Phân vùng không hợp lệ "thiếu `@`", chỉ 1 lỗi duy nhất. |
| **TC-FR01-10** | `email` thiếu phần TLD (`.com`, `.vn`...) | `email`: Không hợp lệ (Missing TLD) | Không có | `{"name":"User A","email":"test@domain","password":"Password123!"}` | HTTP `400 Bad Request`; báo lỗi định dạng email không hợp lệ. | ✅ **VALID** | Phân vùng không hợp lệ "thiếu TLD" theo mẫu `user@domain.com` của FR-01. Ghi chú: RFC vẫn cho phép `user@domain` → đây là diễn giải từ ví dụ trong đặc tả. |
| **TC-FR01-11** | `email` chứa khoảng trắng hoặc nhiều ký tự `@` | `email`: Không hợp lệ (Space / Multi `@`) | Không có | `{"name":"User A","email":"te st@@domain.com","password":"Password123!"}` | HTTP `400 Bad Request`; báo lỗi định dạng email không hợp lệ. | ⚠️ **INCOMPLETE** | Gộp 2 lỗi (khoảng trắng + nhiều `@`) trong 1 giá trị → nếu nhận `400` không biết rule nào bắt, có thể che việc server KHÔNG validate khoảng trắng. → Tách: `"te st@domain.com"` và `"test@@domain.com"`. |
| **TC-FR01-12** | `email` rỗng hoặc thiếu trường `email` | `email`: Không hợp lệ (Empty / Missing) | Không có | `{"name":"User A","email":"","password":"Password123!"}` | HTTP `400 Bad Request`; báo lỗi `email` là bắt buộc. | ⚠️ **INCOMPLETE** | Tên TC là "rỗng HOẶC thiếu trường" nhưng dữ liệu chỉ có `""` → phân vùng "thiếu trường `email`" chưa được bao phủ. → Bổ sung TC body `{"name":"User A","password":"Password123!"}`. |
| **TC-FR01-13** | `password` đúng biên dưới 8 ký tự, đủ 4 nhóm ký tự | `password`: Biên hợp lệ (`len = 8`) | Email chưa tồn tại | `{"name":"User BVA","email":"pw8@domain.com","password":"Abc123!@"}` | HTTP `200 OK`; mật khẩu 8 ký tự thỏa mãn FR-01, đăng ký thành công. | ✅ **VALID** | BVA đúng biên dưới: `"Abc123!@"` = 8 ký tự, đủ 4 nhóm, ký tự đặc biệt thuộc tập cho phép. |
| **TC-FR01-14** | `password` ngay dưới biên (7 ký tự) | `password`: Biên không hợp lệ (`len = 7`) | Email chưa tồn tại | `{"name":"User BVA","email":"pw7@domain.com","password":"Ab123!@"}` | HTTP `400 Bad Request`; báo lỗi mật khẩu phải có tối thiểu 8 ký tự. | ✅ **VALID** | Giá trị ngay dưới biên (7 ký tự); các nhóm ký tự khác đều thỏa → chỉ vi phạm đúng 1 điều kiện. |
| **TC-FR01-15** | `password` thiếu chữ hoa (`A-Z`) | `password`: Không hợp lệ (No uppercase) | Email chưa tồn tại | `{"name":"User P","email":"noupper@domain.com","password":"password123!"}` | HTTP `400 Bad Request`; báo lỗi mật khẩu phải có ít nhất 1 chữ hoa. | ✅ **VALID** | Chỉ vi phạm điều kiện chữ hoa; các điều kiện khác thỏa. |
| **TC-FR01-16** | `password` thiếu chữ thường (`a-z`) | `password`: Không hợp lệ (No lowercase) | Email chưa tồn tại | `{"name":"User P","email":"nolower@domain.com","password":"PASSWORD123!"}` | HTTP `400 Bad Request`; báo lỗi mật khẩu phải có ít nhất 1 chữ thường. | ✅ **VALID** | Chỉ vi phạm điều kiện chữ thường. |
| **TC-FR01-17** | `password` thiếu chữ số (`0-9`) | `password`: Không hợp lệ (No digit) | Email chưa tồn tại | `{"name":"User P","email":"nodigit@domain.com","password":"Password!@#"}` | HTTP `400 Bad Request`; báo lỗi mật khẩu phải có ít nhất 1 chữ số. | ⚠️ **INCOMPLETE** | `"Password!@#"` ngoài thiếu chữ số còn chứa `#` — ký tự mà chính TC-19 coi là không hợp lệ → 2 nguyên nhân lỗi trong 1 input, che lỗi. → Sửa: `"Password!@$"`. |
| **TC-FR01-18** | `password` thiếu ký tự đặc biệt | `password`: Không hợp lệ (No special char) | Email chưa tồn tại | `{"name":"User P","email":"nospec@domain.com","password":"Password1234"}` | HTTP `400 Bad Request`; báo lỗi mật khẩu phải có ít nhất 1 ký tự đặc biệt (`@$!%*?&`). | ✅ **VALID** | Chỉ thiếu ký tự đặc biệt; các điều kiện khác thỏa. |
| **TC-FR01-19** | `password` dùng ký tự đặc biệt ngoài tập quy định (`#`, `~`) | `password`: Không hợp lệ (Invalid special char) | Email chưa tồn tại | `{"name":"User P","email":"outspec@domain.com","password":"Password123#"}` | HTTP `400 Bad Request`; chỉ chấp nhận ký tự đặc biệt trong tập `@$!%*?&` theo FR-01. | ❌ **INVALID** | `"Password123#"` không chứa ký tự nào thuộc tập `@$!%*?&` → thực chất CÙNG phân vùng với TC-18 (thiếu ký tự đặc biệt hợp lệ), không phải phân vùng mới. FR-01 chỉ yêu cầu "có ít nhất 1" ký tự trong tập, KHÔNG cấm ký tự khác → lý do trong oracle sai. → Sửa: input `"Password123!#"`; theo FR-01 hiện tại kết quả mong đợi là `200` (hoặc làm rõ yêu cầu với giảng viên). |
| **TC-FR01-20** | `password` là `null` hoặc sai kiểu dữ liệu (number) | `password`: Không hợp lệ (Null / Wrong type) | Email chưa tồn tại | `{"name":"User P","email":"nullpw@domain.com","password":null}` | HTTP `400 Bad Request`; từ chối mật khẩu `null`/không phải chuỗi, không crash server (không `500`). | ⚠️ **INCOMPLETE** | Gộp `null` và sai kiểu number nhưng dữ liệu chỉ có `null`. → Tách 2 TC: `"password":null` và `"password":12345678`. |

### B. Chuyển đổi trạng thái (State Transitions — 6 kịch bản)

| ID | Tên kịch bản | Chuyển đổi trạng thái | Điều kiện tiên quyết | Hành động / Input | Kết quả mong đợi | Nhãn Audit | Giải thích (ISTQB EP) |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **TC-FR01-21** | Chuyển từ `Unregistered` sang `Registered` | `Unregistered` → `Registered` | Email `state01@domain.com` chưa tồn tại | Gửi `POST /api/register` hợp lệ | HTTP `200 OK`, trả về `id` mới; bản ghi user tồn tại trong hệ thống. | ✅ **VALID** | Transition hợp lệ `Unregistered → Registered`; trạng thái đích được kiểm chứng tiếp bởi TC-24 (login). |
| **TC-FR01-22** | Chặn đăng ký trùng email ở trạng thái `Registered` | `Registered` → `Registered` (Reject) | Email `state01@domain.com` đã đăng ký thành công | Gửi lại `POST /api/register` với cùng email `state01@domain.com` | HTTP `400`/`409 Conflict`; thông báo email đã tồn tại, không tạo bản ghi thứ 2. | ✅ **VALID** | Event không hợp lệ ở trạng thái `Registered` (trùng email); đặc tả không quy định mã lỗi nên chấp nhận `400`/`409`, oracle chính là không tạo bản ghi thứ 2. |
| **TC-FR01-23** | Chặn đăng ký trùng email khác chữ hoa/thường | `Registered` → `Registered` (Reject) | Email `state01@domain.com` đã tồn tại | Gửi `POST /api/register` với `"email":"STATE01@DOMAIN.COM"` | HTTP `400`/`409 Conflict`; email được kiểm tra không phân biệt hoa/thường, từ chối tạo trùng. | ⚠️ **INCOMPLETE** | FR-01 chỉ nói email "duy nhất", KHÔNG quy định so sánh không phân biệt hoa/thường → oracle dựa trên giả định của AI. → Gắn nhãn Assumption và xác nhận yêu cầu; nếu không xác nhận được thì ghi nhận như quan sát, không kết luận bug. |
| **TC-FR01-24** | Chuyển từ `Registered` sang `Authenticated` ngay sau đăng ký | `Registered` → `Authenticated` | Vừa đăng ký `state02@domain.com` / `Password123!` thành công | Gọi `POST /api/login` với đúng cặp email/password vừa đăng ký | HTTP `200 OK`; trả về JWT `token` hợp lệ và đối tượng `user` khớp thông tin đăng ký. | ✅ **VALID** | Transition `Registered → Authenticated`, kiểm chứng end-to-end tài khoản vừa tạo đăng nhập được. |
| **TC-FR01-25** | Đăng ký thất bại không làm bẩn trạng thái `Unregistered` | `Unregistered` → `Unregistered` → `Registered` | Email `retry@domain.com` chưa tồn tại | Bước 1: Gửi `POST /api/register` với password yếu (`"123"`). Bước 2: Gửi lại với `"Password123!"` | Bước 1: HTTP `400`. Bước 2: HTTP `200 OK` (chứng minh lần lỗi không tạo bản ghi rác khóa email). | ✅ **VALID** | Kiểm tra transition lỗi không làm thay đổi trạng thái (không tạo bản ghi rác) — thiết kế tốt. |
| **TC-FR01-26** | Tái đăng ký sau khi tài khoản bị Admin xóa | `Registered` → `Deleted` → `Registered` | Tạo user `reborn@domain.com` (`id = X`), sau đó Admin gọi `DELETE /api/admin/users/X` | Gửi `POST /api/register` lại với `reborn@domain.com` | HTTP `200 OK`; tạo thành công tài khoản mới với `id != X`. | ⚠️ **INCOMPLETE** | (1) Thiếu tiền điều kiện admin token cho `DELETE /api/admin/users/X`. (2) Oracle `id != X` không được đặc tả đảm bảo — SQLite `INTEGER PRIMARY KEY` không `AUTOINCREMENT` có thể tái dùng id → fail giả. → Sửa oracle: `200` + login được bằng mật khẩu mới + `GET /api/orders/my-orders` không chứa đơn của tài khoản cũ. |

### C. Bảo mật (Security — SEC-01 đến SEC-07 — 8 kịch bản)

| ID | Tên kịch bản | Mã bảo mật | Điều kiện tiên quyết | Request / Payload tấn công | Kết quả mong đợi | Nhãn Audit | Giải thích (ISTQB EP) |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **TC-FR01-27** | Kiểm tra mật khẩu không lưu plaintext | **SEC-01** | Đăng ký user `sec01@domain.com` với `Password123!` | Kiểm tra DB/response của `GET /api/admin/users` & `GET /api/users/me`; thử `POST /api/login` bằng chuỗi hash | Mật khẩu trong DB phải được băm (bcrypt/scrypt/argon2), không phải `"Password123!"`; API không bao giờ trả trường `password`. | ⚠️ **INCOMPLETE** | SEC-01 kiểm tra cách lưu trữ → cần đọc DB (`sqlite3`), ngoài phạm vi API, TC không nêu cách truy cập. Bước "login bằng chuỗi hash" không có ý nghĩa kiểm thử; `GET /api/admin/users` cần admin token nhưng không nêu. → Tách: (a) API: response không có trường `password`; (b) DB: cột password có dạng hash `$2a$/$2b$...`. |
| **TC-FR01-28** | SQL Injection trong trường `email` | **SEC-05** | Không có | `{"name":"Hacker","email":"a@b.com' OR '1'='1'--","password":"Password123!"}` | HTTP `400 Bad Request` (lỗi định dạng email); không xảy ra lỗi cú pháp SQLite (`500`), truy vấn dùng Parameterized Query. | ❌ **INVALID** | Payload có khoảng trắng nên bị chặn ở tầng validate email → `400` KHÔNG chứng minh được SEC-05 (truy vấn chưa từng chạm DB); TC luôn pass kể cả khi code nối chuỗi SQL. → Sửa: payload vẫn đúng định dạng email, ví dụ `"x'or'1'='1@domain.com"` (dấu `'` hợp lệ ở local-part); oracle: không `500`, không lộ thông báo lỗi SQLite. |
| **TC-FR01-29** | SQL Injection trong trường `name` | **SEC-05** | Email `sqli_name@domain.com` chưa tồn tại | `{"name":"Robert'); DROP TABLE users;--","email":"sqli_name@domain.com","password":"Password123!"}` | Nếu chấp nhận hoặc từ chối đều không thực thi lệnh SQL; bảng `users` vẫn nguyên vẹn (`GET /api/admin/users` vẫn hoạt động). | ✅ **VALID** | Payload hợp lệ về định dạng nên đi được tới DB; oracle kiểm tra hậu quả (bảng `users` còn nguyên). Bước kiểm chứng cần admin token. |
| **TC-FR01-30** | Stored XSS trong trường `name` | **SEC-04** | Email `xss01@domain.com` chưa tồn tại | `{"name":"<script>alert('XSS')</script>","email":"xss01@domain.com","password":"Password123!"}` | Từ chối (`400`) hoặc sanitize/escape ký tự HTML; khi hiển thị qua UI/Admin không thực thi mã JS. | ⚠️ **INCOMPLETE** | SEC-04 là yêu cầu escape khi HIỂN THỊ trên UI; ở tầng API không quan sát được việc "thực thi JS". → Sửa oracle API: response `Content-Type: application/json`, ghi nhận chuỗi lưu (raw/escaped); phần render chuyển sang GUI test (trang Admin). |
| **TC-FR01-31** | Leo thang đặc quyền qua Mass Assignment (`role: "admin"`) | **SEC-03, SEC-06** | Email `escalate@domain.com` chưa tồn tại | `{"name":"Attacker","email":"escalate@domain.com","password":"Password123!","role":"admin"}` | Hệ thống bỏ qua trường `role` (hoặc từ chối). Sau khi đăng nhập, user mới có `role = "user"` và bị chặn `403` khi gọi `GET /api/admin/users`. | ✅ **VALID** | Mass assignment `role` khi đăng ký — đúng tinh thần SEC-03/SEC-06; oracle 2 bước (`role = user` + `403`) kiểm chứng được. |
| **TC-FR01-32** | Mass Assignment ghi đè `id` tài khoản Admin | **SEC-03, SEC-06** | Admin mặc định có `id = 1` | `{"id":1,"name":"Overwrite","email":"overwrite@domain.com","password":"Password123!"}` | Hệ thống tự sinh `id` mới (auto-increment), không ghi đè user `id = 1`; tài khoản Admin `admin@eshop.com` vẫn nguyên vẹn. | ✅ **VALID** | Mass assignment `id`; oracle kiểm chứng tài khoản admin `id = 1` còn nguyên. |
| **TC-FR01-33** | Gửi JSON sai cú pháp (Malformed JSON) | **Security / Hardening** | Không có | Body raw: `{"name":"A", "email":` với header `Content-Type: application/json` | HTTP `400 Bad Request`; phản hồi JSON gọn gàng, không rò rỉ stack trace / đường dẫn file server. | ✅ **VALID** | Robustness: JSON hỏng → `400`, không rò rỉ stack trace. |
| **TC-FR01-34** | Gửi sai `Content-Type` (`text/plain`) | **Security / Input Validation** | Không có | Header `Content-Type: text/plain`, body chuỗi JSON hợp lệ | HTTP `400` hoặc `415 Unsupported Media Type`; không crash server (`500`). | ✅ **VALID** | Sai `Content-Type` → `express.json()` bỏ qua body → phải `400`/`415`, không `500`. |

### D. Kiểm tra cấu trúc phản hồi (Response Schema Validation — 4 kịch bản)

| ID | Tên kịch bản | Mục tiêu kiểm tra | Điều kiện tiên quyết | Request Input | Kết quả mong đợi (Schema & Contract) | Nhãn Audit | Giải thích (ISTQB EP) |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **TC-FR01-35** | Kiểm tra chính xác Schema thành công (`200 OK`) | Exact schema match | Email `schema01@domain.com` chưa tồn tại | Payload hợp lệ chuẩn | HTTP `200 OK`, Header `Content-Type: application/json`; Body chứa đúng 2 khóa: `message` (`string === "User registered successfully"`) và `id` (`integer > 0`). | ✅ **VALID** | Khớp chính xác schema đặc tả 1.1 (đúng 2 khóa, đúng kiểu). |
| **TC-FR01-36** | Đảm bảo không rò rỉ trường nhạy cảm trong phản hồi | No sensitive data leak | Email `schema02@domain.com` chưa tồn tại | Payload hợp lệ chuẩn | Body JSON KHÔNG chứa `password`, `password_hash`, `resetToken`, `sql`, `stack`. | ✅ **VALID** | Kiểm tra không rò rỉ trường nhạy cảm — phù hợp SEC-01. |
| **TC-FR01-37** | Kiểm tra Schema lỗi khi gửi body rỗng `{}` | Error schema validation | Không có | Body `{}` | HTTP `400 Bad Request`, `Content-Type: application/json`; Body có trường `error` hoặc `message` (string không rỗng), KHÔNG có trường `id`. | ✅ **VALID** | Body rỗng; đặc tả không định nghĩa schema lỗi nên chấp nhận `error`/`message`. |
| **TC-FR01-38** | Kiểm tra Schema lỗi khi đăng ký trùng email | Conflict error schema | Email `test@eshop.com` đã tồn tại | `{"name":"Dup","email":"test@eshop.com","password":"Password123!"}` | HTTP `400`/`409`, `Content-Type: application/json`; Body có `error`/`message` (string rõ ràng), KHÔNG trả về `id` của user đã tồn tại. | ✅ **VALID** | Schema lỗi trùng email + không trả `id` (chống dò tài khoản). Cùng dữ liệu với TC-22 nhưng mục tiêu khác (schema). |

---

# PHẦN 2: FR-08 — Thanh toán / Checkout (`POST /api/checkout`)

## 2.1 Tóm tắt Đặc tả & Ràng buộc Tham số
- **Endpoint:** `POST /api/checkout`
- **Header bắt buộc:** `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Body mẫu:**
  ```json
  {
    "total_amount": 200000,
    "shipping_address": "123 Le Loi, TP.HCM"
  }
  ```
- **Yêu cầu nghiệp vụ cốt lõi (SRS FR-08):**
  - Chỉ người dùng **đã đăng nhập** (JWT hợp lệ) mới được checkout.
  - **Backend bắt buộc tự tính lại `total_amount` từ giỏ hàng**; KHÔNG tin tưởng hay chấp nhận giá trị `total_amount` client gửi lên.
  - Sau khi thanh toán thành công, **giỏ hàng phải được xóa sạch** và tạo đơn hàng mới ở trạng thái `pending`.
- **Phân vùng tương đương (Equivalence Partitions) cho từng tham số:**
  - `Authorization` Header: Hợp lệ (JWT user/admin đang hoạt động) vs. Không hợp lệ (thiếu, rỗng, sai tiền tố `Bearer`, token giả mạo, token hết hạn).
  - `shipping_address`: Hợp lệ (chuỗi địa chỉ không rỗng, hỗ trợ tiếng Việt & dấu `,`, `/`, `-`, `.`) vs. Không hợp lệ (thiếu, `null`, rỗng `""`, chỉ khoảng trắng, quá dài >500 ký tự, sai kiểu dữ liệu).
  - `total_amount`: Hợp lệ (khớp tổng giỏ hàng) vs. Không khớp / Bỏ qua (nhỏ hơn, lớn hơn, bằng `0`, âm, chuỗi, `null`, thiếu trường — Backend phải luôn tự tính từ giỏ hàng).
  - Trạng thái giỏ hàng (Precondition): Có 1 SP (qty = 1), có 1 SP (qty > 1), có nhiều SP khác nhau vs. Giỏ hàng trống.

- **Sơ đồ chuyển đổi trạng thái (FR-08 Cart & Order Lifecycle):**
  `Cart: Empty` --(`POST /api/checkout`)--> `Cart: Empty` *(Từ chối 400, không tạo đơn)*
  `Cart: Non-Empty` --(`POST /api/checkout` hợp lệ)--> `Cart: Empty` + `Order: pending`
  `Cart: Non-Empty` --(`POST /api/checkout` lỗi validation/auth)--> `Cart: Non-Empty` *(Rollback, giữ nguyên giỏ)*
  `Order: pending` --(`PUT /api/orders/:id/cancel`)--> `Order: canceled` *(Tương thích FR-10)*

## 2.2 Danh sách 38 Kịch bản Kiểm thử (FR-08)

### A. Phân vùng tương đương & Giá trị biên (Domain Partitions & BVA — 16 kịch bản)

| ID | Tên kịch bản | Tham số & Phân vùng | Điều kiện tiên quyết | Request Body / Input | Kết quả mong đợi | Nhãn Audit | Giải thích (ISTQB EP) |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **TC-FR08-01** | Checkout thành công với 1 sản phẩm (qty = 1) | Giỏ hàng: 1 SP (`100,000₫ × 1`); `shipping_address`: Hợp lệ | User đã login; đã `POST /api/cart` 1 SP giá `100000`, qty `1` | `{"total_amount":100000,"shipping_address":"123 Le Loi, Q1, TP.HCM"}` | HTTP `200`/`201`; tạo đơn thành công với `total_amount = 100000`, `status = "pending"`. | ✅ **VALID** | Nominal: giỏ 1 SP, `total_amount` khớp giỏ, địa chỉ hợp lệ; trạng thái `pending` theo FR-10. |
| **TC-FR08-02** | Checkout thành công với 1 sản phẩm số lượng lớn (`qty = 5`) | Giỏ hàng: 1 SP (`100,000₫ × 5`) | User đã login; giỏ hàng có 1 SP giá `100000`, qty `5` | `{"total_amount":500000,"shipping_address":"45 Nguyen Hue, Q1, TP.HCM"}` | HTTP `200`/`201`; tổng đơn hàng server tính đúng bằng `500000`. | ✅ **VALID** | Phân vùng giỏ "1 SP, qty > 1" (kiểm tra price × qty). Lưu ý: qty = 5 không phải "giá trị biên". |
| **TC-FR08-03** | Checkout thành công với nhiều sản phẩm khác nhau trong giỏ | Giỏ hàng: Nhiều SP (`100k×2 + 150k×1 = 350k`) | User đã login; giỏ có SP1 (`100000 × 2`) & SP2 (`150000 × 1`) | `{"total_amount":350000,"shipping_address":"78 Tran Hung Dao, Q5, TP.HCM"}` | HTTP `200`/`201`; tổng đơn hàng server tính đúng bằng `350000`. | ✅ **VALID** | Phân vùng giỏ "nhiều SP khác nhau" (kiểm tra phép cộng). |
| **TC-FR08-04** | `shipping_address` có ký tự tiếng Việt có dấu & ký tự địa chỉ (`/`, `,`, `-`) | `shipping_address`: Hợp lệ (UTF-8) | User đã login; giỏ hàng có SP (`200000`) | `{"total_amount":200000,"shipping_address":"Số 12/4B Đường 3/2, Phường 14, Quận 10, TP. Hồ Chí Minh"}` | HTTP `200`/`201`; lưu nguyên vẹn chuỗi địa chỉ tiếng Việt. | ✅ **VALID** | Phân vùng hợp lệ UTF-8 + ký tự đặc thù địa chỉ VN. |
| **TC-FR08-05** | `shipping_address` độ dài biên ngắn hợp lệ | `shipping_address`: Biên hợp lệ (ngắn) | User đã login; giỏ hàng có SP (`200000`) | `{"total_amount":200000,"shipping_address":"1A Q1"}` | HTTP `200`/`201`; chấp nhận địa chỉ ngắn hợp lệ. | ⚠️ **INCOMPLETE** | Gọi là "biên ngắn" nhưng đặc tả không quy định độ dài tối thiểu; `"1A Q1"` (5 ký tự) không phải giá trị biên. → Sửa: dùng 1 ký tự `"A"` (biên ngay trên rỗng) hoặc đổi tên thành phân vùng hợp lệ thông thường. |
| **TC-FR08-06** | `shipping_address` rỗng (`""`) | `shipping_address`: Không hợp lệ (Rỗng) | User đã login; giỏ hàng có SP (`200000`) | `{"total_amount":200000,"shipping_address":""}` | HTTP `400 Bad Request`; báo lỗi địa chỉ giao hàng bắt buộc. | ✅ **VALID** | Phân vùng không hợp lệ "rỗng" (đặc tả không ghi chữ "bắt buộc" nhưng địa chỉ là dữ liệu giao hàng tối thiểu → giả định hợp lý). |
| **TC-FR08-07** | `shipping_address` chỉ chứa khoảng trắng | `shipping_address`: Không hợp lệ (Whitespace) | User đã login; giỏ hàng có SP (`200000`) | `{"total_amount":200000,"shipping_address":"     "}` | HTTP `400 Bad Request`; từ chối địa chỉ chỉ có khoảng trắng. | ✅ **VALID** | Phân vùng không hợp lệ "chỉ khoảng trắng". |
| **TC-FR08-08** | Thiếu trường `shipping_address` | `shipping_address`: Không hợp lệ (Missing) | User đã login; giỏ hàng có SP (`200000`) | `{"total_amount":200000}` | HTTP `400 Bad Request`; báo thiếu trường `shipping_address`. | ✅ **VALID** | Phân vùng không hợp lệ "thiếu trường". |
| **TC-FR08-09** | `shipping_address` là `null` hoặc sai kiểu dữ liệu (số/mảng) | `shipping_address`: Không hợp lệ (Null / Wrong type) | User đã login; giỏ hàng có SP (`200000`) | `{"total_amount":200000,"shipping_address":12345}` | HTTP `400 Bad Request`; từ chối dữ liệu sai kiểu, không lỗi `500`. | ⚠️ **INCOMPLETE** | Gộp `null` và sai kiểu nhưng dữ liệu chỉ có number. → Tách: `null`, `12345`, `["a"]`. |
| **TC-FR08-10** | `shipping_address` quá dài (>500 ký tự) | `shipping_address`: Biên trên không hợp lệ | User đã login; giỏ hàng có SP (`200000`) | `{"total_amount":200000,"shipping_address":"A" * 1000}` | HTTP `400 Bad Request` (hoặc cắt/giới hạn độ dài an toàn theo chính sách), không crash server. | ❌ **INVALID** | (1) Giới hạn 500 ký tự do AI tự đặt, không có trong đặc tả; (2) dùng 1000 thay vì 500/501 → không phải BVA; (3) oracle "400 HOẶC cắt chuỗi" không xác định. → Sửa: đổi thành TC robustness "chuỗi 10.000 ký tự", oracle duy nhất: không `5xx`, server không treo. |
| **TC-FR08-11** | Không truyền trường `total_amount` trong body | `total_amount`: Omitted (Server tự tính) | User đã login; giỏ hàng thực tế = `200000` | `{"shipping_address":"123 Le Loi, TP.HCM"}` | Theo FR-08, Backend tự tính tổng tiền từ giỏ hàng → HTTP `200`/`201` với `total_amount = 200000` (hoặc nếu bắt buộc thì `400` nhưng không lưu `null`/`0`). | ❌ **INVALID** | Oracle chấp nhận "`400` nếu bắt buộc" — nhưng FR-08 yêu cầu backend tự tính, không phụ thuộc `total_amount` client. Nếu server bắt buộc trường này thì chính là vi phạm FR-08 → oracle cho pass một hành vi sai. → Sửa: duy nhất `200`/`201` và `GET /api/orders/:id` có `total_amount = 200000`. |
| **TC-FR08-12** | `total_amount` client gửi lớn hơn tổng giỏ hàng | `total_amount`: Không khớp (Cao hơn) | User đã login; giỏ hàng thực tế = `200000` | `{"total_amount":9999999,"shipping_address":"123 Le Loi, TP.HCM"}` | Backend bỏ qua giá trị client và tính lại = `200000` (hoặc từ chối `400`); KHÔNG lưu `9999999`. | ⚠️ **INCOMPLETE** | Oracle đúng FR-08 nhưng thiếu bước kiểm chứng: response checkout không được đặc tả trả `total_amount` → phải thêm Bước 2 `GET /api/orders/:id`. Cùng phân vùng "client total ≠ cart total" với TC-30. |
| **TC-FR08-13** | `total_amount` client gửi là chuỗi ký tự (`"abc"`) | `total_amount`: Sai kiểu dữ liệu (String) | User đã login; giỏ hàng thực tế = `200000` | `{"total_amount":"hai tram ngan","shipping_address":"123 Le Loi, TP.HCM"}` | Backend bỏ qua giá trị client (tính `200000`) hoặc trả `400 Bad Request`; KHÔNG lưu `NaN`/chuỗi và không lỗi `500`. | ⚠️ **INCOMPLETE** | Như TC-12: thiếu bước `GET /api/orders/:id` để chứng minh không lưu `NaN`/chuỗi. |
| **TC-FR08-14** | `total_amount` client gửi là `null` | `total_amount`: Null | User đã login; giỏ hàng thực tế = `200000` | `{"total_amount":null,"shipping_address":"123 Le Loi, TP.HCM"}` | Backend tự tính `200000` (hoặc trả `400`); không lưu `null` vào cột `total_amount` của đơn hàng. | ⚠️ **INCOMPLETE** | Như TC-12: thiếu bước `GET /api/orders/:id` để chứng minh không lưu `null`. |
| **TC-FR08-15** | Tài khoản Admin hợp lệ thực hiện Checkout | Role: `admin` (User đã đăng nhập) | Admin đã login; đã thêm SP vào giỏ hàng (`100000`) | `{"total_amount":100000,"shipping_address":"Admin Office, Q1"}` | HTTP `200`/`201`; Admin cũng là người dùng đã đăng nhập nên checkout thành công bình thường. | ✅ **VALID** | Đặc tả không cấm admin checkout; phân vùng role `admin` của "người dùng đã đăng nhập". |
| **TC-FR08-16** | Checkout khi sản phẩm trong giỏ có giá trị lớn (biên số lớn) | Giỏ hàng: Giá trị lớn (`100,000,000₫`) | User đã login; giỏ có SP giá `50000000`, qty `2` | `{"total_amount":100000000,"shipping_address":"123 Le Loi, TP.HCM"}` | HTTP `200`/`201`; tính toán chính xác `100000000`, không tràn số nguyên. | ⚠️ **INCOMPLETE** | 100.000.000 không phải biên (JS Number an toàn tới 2^53−1, SQLite INTEGER 8 byte) → không kiểm được "tràn số". Thiếu tiền điều kiện admin tạo SP giá 50.000.000. → Đổi tên thành "giá trị lớn" hoặc dùng giá trị gần `Number.MAX_SAFE_INTEGER`. |

### B. Chuyển đổi trạng thái (State Transitions — 7 kịch bản)

| ID | Tên kịch bản | Chuyển đổi trạng thái | Điều kiện tiên quyết | Hành động / Input | Kết quả mong đợi | Nhãn Audit | Giải thích (ISTQB EP) |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **TC-FR08-17** | Checkout khi giỏ hàng trống | `Cart: Empty` → `Cart: Empty` (Reject) | User đã login; `GET /api/cart` trả về `[]` | Gửi `POST /api/checkout` với địa chỉ hợp lệ | HTTP `400 Bad Request`; báo lỗi giỏ hàng trống, không tạo đơn hàng mới. | ✅ **VALID** | Event checkout ở trạng thái `Cart: Empty` → từ chối, không tạo đơn. |
| **TC-FR08-18** | Checkout thành công tự động xóa sạch giỏ hàng | `Cart: Non-Empty` → `Cart: Empty` + `Order: pending` | User đã login; giỏ có 2 SP | Bước 1: `POST /api/checkout` hợp lệ. Bước 2: Gọi `GET /api/cart` | Bước 1: HTTP `200`/`201`. Bước 2: `GET /api/cart` trả về mảng rỗng `[]`. | ✅ **VALID** | Transition chính `Non-Empty → Empty + Order pending`, có bước kiểm chứng `GET /api/cart` (FR-08: xóa giỏ sau thanh toán). |
| **TC-FR08-19** | Ngăn chặn Double Submit / Replay Checkout ngay sau khi đã đặt | `Cart: Empty` (Post-Checkout) → Reject | Vừa hoàn tất `POST /api/checkout` thành công ở bước trước | Gửi lại y nguyên request `POST /api/checkout` lần 2 | HTTP `400 Bad Request` (giỏ hàng hiện đã trống); không tạo đơn hàng trùng lặp thứ 2. | ✅ **VALID** | Replay/double submit ở trạng thái sau checkout — transition không hợp lệ, oracle rõ. |
| **TC-FR08-20** | Checkout thất bại do lỗi dữ liệu không làm mất giỏ hàng | `Cart: Non-Empty` → `Cart: Non-Empty` (Rollback) | User đã login; giỏ có 1 SP (`100000`) | Bước 1: `POST /api/checkout` với `shipping_address: ""`. Bước 2: `GET /api/cart` | Bước 1: HTTP `400`. Bước 2: Giỏ hàng vẫn còn nguyên 1 SP (`100000`). | ✅ **VALID** | Transition lỗi validation không thay đổi giỏ (rollback), có bước kiểm chứng. |
| **TC-FR08-21** | Checkout thất bại do lỗi xác thực không làm thay đổi giỏ hàng | `Cart: Non-Empty` → `Cart: Non-Empty` (No change) | User đã có 1 SP trong giỏ | Bước 1: `POST /api/checkout` với token sai. Bước 2: Dùng token đúng gọi `GET /api/cart` | Bước 1: HTTP `401`/`403`. Bước 2: Giỏ hàng vẫn nguyên vẹn, không có đơn hàng mới. | ✅ **VALID** | Transition lỗi auth không thay đổi giỏ, có bước kiểm chứng. |
| **TC-FR08-22** | Kiểm tra đơn hàng vừa tạo có trạng thái khởi tạo `pending` trong lịch sử | `Order: Created` → `status = pending` | User vừa checkout thành công đơn ID `X` | Gọi `GET /api/orders/my-orders` và `GET /api/orders/X` | Đơn hàng `X` xuất hiện với `status === "pending"`, đúng `total_amount` và `shipping_address`. | ✅ **VALID** | Trạng thái khởi tạo `pending` theo FR-10, kiểm chứng qua 2 endpoint. |
| **TC-FR08-23** | Đơn hàng vừa tạo từ FR-08 tương thích chuyển trạng thái hủy (FR-10) | `Order: pending` → `Order: canceled` | User vừa checkout tạo đơn ID `X` (`status = pending`) | Gọi `PUT /api/orders/X/cancel` bằng token của chính user đó | HTTP `200 OK`; trạng thái đơn `X` chuyển từ `pending` sang `canceled` hợp lệ theo FR-10. | ✅ **VALID** | Transition hợp lệ `pending → canceled` theo FR-10 bởi chính chủ đơn. |

### C. Bảo mật (Security — SEC-02, SEC-04, SEC-05 & Business Logic — 11 kịch bản)

| ID | Tên kịch bản | Mã bảo mật | Điều kiện tiên quyết | Request / Payload tấn công | Kết quả mong đợi | Nhãn Audit | Giải thích (ISTQB EP) |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **TC-FR08-24** | Checkout không có header `Authorization` | **SEC-02** | Không truyền header `Authorization` | `POST /api/checkout` với body hợp lệ | HTTP `401 Unauthorized`; từ chối truy cập. | ✅ **VALID** | SEC-02: thiếu token → `401`. |
| **TC-FR08-25** | Checkout với JWT Token giả mạo / sai chữ ký | **SEC-02** | Header `Authorization: Bearer fake.jwt.token` | `POST /api/checkout` với body hợp lệ | HTTP `401`/`403`; từ chối token không hợp lệ. | ✅ **VALID** | SEC-02: token sai chữ ký. |
| **TC-FR08-26** | Checkout với JWT Token đã hết hạn (Expired Token) | **SEC-02** | Dùng JWT có `exp` trong quá khứ | `POST /api/checkout` với body hợp lệ | HTTP `401`/`403`; yêu cầu đăng nhập lại. | ⚠️ **INCOMPLETE** | Tiền điều kiện không thực thi được như mô tả: không thể tạo JWT có `exp` quá khứ nếu không có secret. → Nêu cách lấy: ký bằng `JWT_SECRET` trong cấu hình SUT local, hoặc chờ hết hạn theo `expiresIn`; cần kiểm tra trước SUT có đặt `exp` hay không. |
| **TC-FR08-27** | Checkout với header `Authorization` sai định dạng (thiếu `Bearer `) | **SEC-02** | Header `Authorization: <raw_token_without_Bearer>` | `POST /api/checkout` với body hợp lệ | HTTP `401 Unauthorized`; từ chối định dạng header sai chuẩn. | ✅ **VALID** | SEC-02: sai định dạng header (thiếu `Bearer `). |
| **TC-FR08-28** | Tấn công sửa giá (Price Tampering): `total_amount = 0` | **FR-08 / Business Logic** | User đã login; giỏ hàng thực tế = `200000` | `{"total_amount":0,"shipping_address":"123 Le Loi, TP.HCM"}` | Backend PHẢI tự tính lại = `200000` (hoặc từ chối `400`); tuyệt đối KHÔNG tạo đơn giá `0₫`. | ⚠️ **INCOMPLETE** | Ý tưởng đúng (FR-08) nhưng thiếu bước kiểm chứng `GET /api/orders/:id` để chứng minh không lưu đơn `0₫`. |
| **TC-FR08-29** | Tấn công sửa giá (Price Tampering): `total_amount` số âm (`-500000`) | **FR-08 / Business Logic** | User đã login; giỏ hàng thực tế = `200000` | `{"total_amount":-500000,"shipping_address":"123 Le Loi, TP.HCM"}` | Backend PHẢI tự tính lại = `200000` (hoặc từ chối `400`); tuyệt đối KHÔNG tạo đơn giá âm. | ⚠️ **INCOMPLETE** | Như TC-28: thiếu bước kiểm chứng `GET /api/orders/:id` để chứng minh không lưu đơn âm. |
| **TC-FR08-30** | Tấn công sửa giá (Price Tampering): `total_amount = 1` (nhỏ hơn thực tế) | **FR-08 / Business Logic** | User đã login; giỏ hàng thực tế = `500000` | `{"total_amount":1,"shipping_address":"123 Le Loi, TP.HCM"}` | Đơn hàng lưu trong DB (kiểm tra qua `GET /api/orders/:id`) phải có `total_amount = 500000`, không phải `1`. | ✅ **VALID** | Price tampering có bước kiểm chứng giá trị lưu qua `GET /api/orders/:id` — mẫu đúng cho nhóm này. |
| **TC-FR08-31** | IDOR — Giả mạo `user_id` của người dùng khác trong body | **SEC-02 / IDOR** | User A (`id = 2`) đã login, giỏ có SP; User B có `id = 3` | `{"user_id":3,"total_amount":200000,"shipping_address":"123 Le Loi"}` | Backend chỉ lấy `user_id` từ JWT Token (User A = `2`); User B không bị gán đơn hàng này. | ⚠️ **INCOMPLETE** | Ý tưởng IDOR đúng nhưng thiếu bước kiểm chứng: login User B gọi `GET /api/orders/my-orders` không thấy đơn; User A thấy đơn. |
| **TC-FR08-32** | Mass Assignment — Cố tình đặt `status: "delivered"` khi checkout | **SEC-06 / State Integrity** | User đã login; giỏ có SP (`200000`) | `{"total_amount":200000,"shipping_address":"123 Le Loi","status":"delivered"}` | Backend bỏ qua trường `status` từ client; đơn hàng mới luôn khởi tạo ở `status = "pending"`. | ⚠️ **INCOMPLETE** | Mass assignment `status` đúng, nhưng thiếu bước `GET /api/orders/:id` để kiểm tra `status === "pending"`. |
| **TC-FR08-33** | Stored XSS trong `shipping_address` | **SEC-04 (FR-18)** | User đã login; giỏ có SP (`200000`) | `{"total_amount":200000,"shipping_address":"<img src=x onerror=alert('XSS')>"}` | Từ chối (`400`) hoặc escape an toàn; khi Admin xem đơn hàng (FR-18) không render/thực thi mã HTML/JS. | ⚠️ **INCOMPLETE** | SEC-04/FR-18 là yêu cầu hiển thị an toàn trên UI Admin → oracle "không render/thực thi" không kiểm chứng được ở tầng API. → Oracle API: lưu thành công/`400`, response là JSON; phần render chuyển sang GUI test. |
| **TC-FR08-34** | SQL Injection trong `shipping_address` | **SEC-05** | User đã login; giỏ có SP (`200000`) | `{"total_amount":200000,"shipping_address":"123 Le Loi'); DROP TABLE orders;--"}` | Dùng Parameterized Query; không lỗi SQLite (`500`), bảng `orders` vẫn nguyên vẹn. | ✅ **VALID** | Payload SQLi đi tới DB (không bị validate chặn); oracle kiểm tra hậu quả (bảng `orders` còn nguyên, không `500`). |

### D. Kiểm tra cấu trúc phản hồi (Response Schema Validation — 4 kịch bản)

| ID | Tên kịch bản | Mục tiêu kiểm tra | Điều kiện tiên quyết | Request Input | Kết quả mong đợi (Schema & Contract) | Nhãn Audit | Giải thích (ISTQB EP) |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **TC-FR08-35** | Kiểm tra Schema phản hồi Checkout thành công | Success schema match | User đã login; giỏ có SP (`200000`) | Body hợp lệ chuẩn | HTTP `200`/`201`, `Content-Type: application/json`; Body chứa `message` (string) và `orderId`/`id` (integer > 0). | ⚠️ **INCOMPLETE** | Đặc tả 4.3 KHÔNG định nghĩa response checkout → `message`, `orderId`/`id` là phỏng đoán; "hoặc" làm schema không xác định. → Chạy thử, chốt 1 schema cụ thể, ghi nhận Spec Gap. |
| **TC-FR08-36** | Kiểm tra Schema chi tiết đơn hàng tạo ra qua `GET /api/orders/:id` | Persisted order schema | Vừa checkout thành công đơn `orderId` | Gọi `GET /api/orders/<orderId>` | Trả về JSON có đủ trường chuẩn: `id` (int), `user_id` (int), `total_amount` (number = `200000`), `shipping_address` (string), `status` (`"pending"`), `created_at` (timestamp). | ⚠️ **INCOMPLETE** | Đặc tả 4.5 không liệt kê trường của đơn hàng; `user_id`, `created_at`... là phỏng đoán. → Chốt schema thực tế, ghi nhận Spec Gap. |
| **TC-FR08-37** | Kiểm tra Schema lỗi khi gửi body rỗng `{}` hoặc JSON hỏng | Error schema validation | User đã login; giỏ có SP | Body `{}` hoặc raw JSON hỏng | HTTP `400 Bad Request`, `Content-Type: application/json`; chứa `error`/`message` (string), không rò rỉ stack trace. | ⚠️ **INCOMPLETE** | Gộp `{}` (thiếu trường) và JSON hỏng (lỗi parse) — 2 phân vùng khác nhau, xử lý ở 2 tầng khác nhau. → Tách 2 TC. |
| **TC-FR08-38** | Kiểm tra Schema lỗi `401 Unauthorized` | Auth error schema | Không gửi header `Authorization` | Body hợp lệ | HTTP `401`, `Content-Type: application/json`; chứa `error`/`message` rõ ràng, không tạo đơn, không lộ thông tin nội bộ. | ✅ **VALID** | Schema lỗi `401` rõ ràng, không tạo đơn. |

---

# PHẦN 3: FR-17 — Quản lý Mã Giảm Giá / Coupon CRUD (`GET /api/coupons`, `POST /api/admin/coupons`, `DELETE /api/admin/coupons/:id`)

## 3.1 Tóm tắt Đặc tả & Ràng buộc Tham số
- **Endpoints (Đều yêu cầu Header `Authorization: Bearer <admin_token>` và `role = 'admin'`):**
  1. **Xem danh sách:** `GET /api/coupons`
  2. **Thêm mới:** `POST /api/admin/coupons`
     ```json
     {
       "code": "TET2025",
       "type": "percent",
       "discount_value": 15,
       "min_order_amount": 200000,
       "expired_at": "2025-01-31",
       "max_uses_per_user": 1
     }
     ```
  3. **Xóa mã:** `DELETE /api/admin/coupons/:id`
- **Phân vùng tương đương (Equivalence Partitions) cho từng tham số:**
  - `code`: Hợp lệ (chuỗi không rỗng, duy nhất) vs. Không hợp lệ (rỗng, chỉ khoảng trắng, thiếu, trùng mã đã có, sai kiểu).
  - `type`: Hợp lệ (`"percent"`, `"fixed"`) vs. Không hợp lệ (chuỗi khác enum như `"cash"`, rỗng, thiếu, `null`, số).
  - `discount_value`: Hợp lệ (số dương `> 0`; riêng `percent` phải `<= 100`) vs. Không hợp lệ (`0`, số âm `-10`, `percent > 100` như `101`, thiếu, `null`, chuỗi).
  - `min_order_amount`: Hợp lệ (số `>= 0`: `0`, `1`, `200000`) vs. Không hợp lệ (số âm `-1`, thiếu, `null`, chuỗi).
  - `expired_at`: Hợp lệ (định dạng `YYYY-MM-DD`, ngày hợp lệ) vs. Không hợp lệ (sai định dạng `31-01-2025`, ngày không tồn tại `2025-02-30`, rỗng, thiếu, `null`).
  - `max_uses_per_user`: Hợp lệ (số nguyên `>= 1`: `1`, `2`, `100`) vs. Không hợp lệ (`0`, `-1`, số thập phân `1.5`, thiếu, `null`, chuỗi).
  - Path param `:id` (`DELETE`): Hợp lệ (`id` số nguyên dương đang tồn tại) vs. Không hợp lệ (`id` không tồn tại `999999`, `0`, `-1`, chuỗi không phải số `abc`).

- **Sơ đồ chuyển đổi trạng thái (FR-17 Coupon Lifecycle):**
  `Not Exists` --(`POST /api/admin/coupons` hợp lệ)--> `Active` --(`GET /api/coupons`)--> `Visible in List`
  `Active` --(`POST /api/admin/coupons` trùng `code`)--> `Active` *(Từ chối 400/409)*
  `Active` --(`DELETE /api/admin/coupons/:id`)--> `Deleted` --(`DELETE` lần 2)--> `Deleted` *(404 Not Found)*
  `Deleted` --(`POST /api/admin/coupons` lại cùng `code`)--> `Active` *(Tái tạo thành công)*

## 3.2 Danh sách 39 Kịch bản Kiểm thử (FR-17)

### A. Phân vùng tương đương & Giá trị biên (Domain Partitions & BVA — 20 kịch bản)

| ID | Tên kịch bản | Endpoint & Tham số | Điều kiện tiên quyết | Request Input | Kết quả mong đợi | Nhãn Audit | Giải thích (ISTQB EP) |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **TC-FR17-01** | Tạo mã giảm giá `percent` hợp lệ chuẩn | `POST /api/admin/coupons` (`type = percent`) | Admin đã login; mã `SALE2026` chưa tồn tại | `{"code":"SALE2026","type":"percent","discount_value":15,"min_order_amount":200000,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `200`/`201`; tạo mã giảm giá thành công. | ✅ **VALID** | Nominal `type = percent`, tất cả trường hợp lệ theo FR-17. |
| **TC-FR17-02** | Tạo mã giảm giá `fixed` hợp lệ chuẩn | `POST /api/admin/coupons` (`type = fixed`) | Admin đã login; mã `FIX50K` chưa tồn tại | `{"code":"FIX50K","type":"fixed","discount_value":50000,"min_order_amount":300000,"expired_at":"2099-12-31","max_uses_per_user":2}` | HTTP `200`/`201`; tạo mã giảm giá cố định thành công. | ✅ **VALID** | Nominal `type = fixed` — phân vùng hợp lệ thứ 2 của enum. |
| **TC-FR17-03** | `code` rỗng (`""`) hoặc chỉ chứa khoảng trắng | `code`: Không hợp lệ (Empty/Whitespace) | Admin đã login | `{"code":"   ","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; báo lỗi `code` bắt buộc không được rỗng. | ⚠️ **INCOMPLETE** | Tên TC "rỗng HOẶC khoảng trắng" nhưng dữ liệu chỉ có `"   "`. → Tách thêm TC `"code":""`. |
| **TC-FR17-04** | Thiếu trường `code` | `code`: Không hợp lệ (Missing) | Admin đã login | Body bỏ trường `code`, các trường khác hợp lệ | HTTP `400 Bad Request`; báo thiếu trường `code`. | ✅ **VALID** | Phân vùng "thiếu trường `code`" (FR-17: bắt buộc). |
| **TC-FR17-05** | `type` nằm ngoài enum (`"voucher"`) | `type`: Không hợp lệ (Invalid enum) | Admin đã login | `{"code":"BADTYPE","type":"voucher","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; chỉ chấp nhận `type` là `"percent"` hoặc `"fixed"`. | ✅ **VALID** | Phân vùng ngoài enum `percent/fixed`. |
| **TC-FR17-06** | Thiếu trường `type` hoặc `type = null` | `type`: Không hợp lệ (Missing/Null) | Admin đã login | `{"code":"NULLTYPE","type":null,"discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; từ chối `type` null/thiếu. | ⚠️ **INCOMPLETE** | Tên TC "thiếu HOẶC null" nhưng dữ liệu chỉ có `null`. → Tách thêm TC bỏ trường `type`. |
| **TC-FR17-07** | `discount_value` ở biên hợp lệ nhỏ nhất (`1`) | `discount_value`: Biên hợp lệ (`> 0`) | Admin đã login | `{"code":"MINVAL1","type":"percent","discount_value":1,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `200`/`201`; chấp nhận `discount_value = 1`. | ✅ **VALID** | Biên dưới của "dương" với số nguyên. Ghi chú: nếu cho phép số thập phân thì biên thực là `0.01`. |
| **TC-FR17-08** | `discount_value = 0` (ngay dưới biên hợp lệ) | `discount_value`: Biên không hợp lệ (`= 0`) | Admin đã login | `{"code":"ZERO_VAL","type":"fixed","discount_value":0,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; `discount_value` phải là số dương (`> 0`). | ✅ **VALID** | Ngay dưới biên `> 0` → `400`. |
| **TC-FR17-09** | `discount_value` là số âm (`-15`) | `discount_value`: Không hợp lệ (`< 0`) | Admin đã login | `{"code":"NEG_VAL","type":"percent","discount_value":-15,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; từ chối giá trị giảm âm. | ✅ **VALID** | Phân vùng số âm. |
| **TC-FR17-10** | `discount_value = 100` với `type = "percent"` (biên trên hợp lệ) | `discount_value`: Biên trên `percent` (`= 100`) | Admin đã login | `{"code":"FREE100","type":"percent","discount_value":100,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `200`/`201`; giảm 100% hợp lệ. | ✅ **VALID** | Ràng buộc `≤ 100` cho `percent` không ghi trong FR-17 nhưng suy ra từ công thức FR-09 (giảm > 100% → `final_amount` âm) → yêu cầu ngầm hợp lý, cần ghi chú. |
| **TC-FR17-11** | `discount_value = 101` với `type = "percent"` (vượt 100%) | `discount_value`: Vượt biên `percent` (`> 100`) | Admin đã login | `{"code":"OVER100","type":"percent","discount_value":101,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; phần trăm giảm giá không được vượt quá 100%. | ✅ **VALID** | Ngay trên biên `100` của `percent` (yêu cầu ngầm như TC-10). |
| **TC-FR17-12** | `discount_value` sai kiểu dữ liệu (chuỗi `"muoi"`) | `discount_value`: Sai kiểu (String) | Admin đã login | `{"code":"STRVAL","type":"fixed","discount_value":"muoi","min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; báo lỗi kiểu dữ liệu số, không crash `500`. | ✅ **VALID** | Phân vùng sai kiểu (string). |
| **TC-FR17-13** | `min_order_amount = 0` (biên dưới hợp lệ `>= 0`) | `min_order_amount`: Biên hợp lệ (`= 0`) | Admin đã login | `{"code":"MINZERO","type":"fixed","discount_value":10000,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `200`/`201`; chấp nhận đơn tối thiểu bằng `0`. | ✅ **VALID** | Biên dưới hợp lệ `min_order_amount = 0` (FR-17: `>= 0`). |
| **TC-FR17-14** | `min_order_amount = -1` (dưới biên hợp lệ) | `min_order_amount`: Không hợp lệ (`< 0`) | Admin đã login | `{"code":"MINNEG","type":"fixed","discount_value":10000,"min_order_amount":-1,"expired_at":"2099-12-31","max_uses_per_user":1}` | HTTP `400 Bad Request`; `min_order_amount` phải `>= 0`. | ✅ **VALID** | Ngay dưới biên `-1`. |
| **TC-FR17-15** | `max_uses_per_user = 0` và `-1` (dưới biên `>= 1`) | `max_uses_per_user`: Không hợp lệ (`< 1`) | Admin đã login | `{"code":"USEZERO","type":"percent","discount_value":10,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":0}` | HTTP `400 Bad Request`; `max_uses_per_user` phải `>= 1`. | ⚠️ **INCOMPLETE** | Tiêu đề "0 và -1" nhưng dữ liệu chỉ có `0`. `0` là giá trị biên, `-1` cùng phân vùng `< 1` → sửa tiêu đề hoặc tách TC cho rõ. |
| **TC-FR17-16** | `max_uses_per_user` là số thập phân (`1.5`) | `max_uses_per_user`: Không hợp lệ (Float) | Admin đã login | `{"code":"USEFLOAT","type":"percent","discount_value":10,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1.5}` | HTTP `400 Bad Request`; số lượt sử dụng phải là số nguyên `>= 1`. | ✅ **VALID** | Phân vùng số thập phân với trường số nguyên. |
| **TC-FR17-17** | `expired_at` sai định dạng (`"31-12-2099"` / `"invalid-date"`) | `expired_at`: Không hợp lệ (Format) | Admin đã login | `{"code":"BADDATE","type":"percent","discount_value":10,"min_order_amount":0,"expired_at":"31-12-2099","max_uses_per_user":1}` | HTTP `400 Bad Request`; yêu cầu ngày đúng định dạng `YYYY-MM-DD`. | ⚠️ **INCOMPLETE** | Gộp 2 giá trị (`"31-12-2099"`, `"invalid-date"`). Đặc tả chỉ đưa ví dụ `"2025-01-31"`, không quy định bắt buộc ISO → oracle là giả định. → Tách TC và gắn nhãn Assumption. |
| **TC-FR17-18** | `expired_at` là ngày không tồn tại trên lịch (`"2025-02-30"`) hoặc rỗng | `expired_at`: Không hợp lệ (Invalid calendar / Empty) | Admin đã login | `{"code":"FEB30","type":"percent","discount_value":10,"min_order_amount":0,"expired_at":"2025-02-30","max_uses_per_user":1}` | HTTP `400 Bad Request`; từ chối ngày không hợp lệ. | ⚠️ **INCOMPLETE** | Gộp "ngày không tồn tại" và "rỗng" — 2 phân vùng khác nhau (sai ngữ nghĩa vs thiếu giá trị bắt buộc). → Tách 2 TC. |
| **TC-FR17-19** | Xóa mã giảm giá với `:id` không tồn tại (`999999`) | `DELETE /api/admin/coupons/:id` (`id` Not Found) | Admin đã login | `DELETE /api/admin/coupons/999999` | HTTP `404 Not Found`; báo không tìm thấy mã giảm giá. | ✅ **VALID** | Path param `:id` không tồn tại → `404`. |
| **TC-FR17-20** | Xóa mã giảm giá với `:id` không phải số (`abc`) hoặc âm (`-5`) | `DELETE /api/admin/coupons/:id` (`id` Invalid type/neg) | Admin đã login | `DELETE /api/admin/coupons/abc` (và `-5`) | HTTP `400 Bad Request` (hoặc `404`); không gây lỗi `500`. | ⚠️ **INCOMPLETE** | Gộp `abc` và `-5` (2 phân vùng: sai kiểu vs số âm) và oracle "`400` hoặc `404`" không xác định. → Tách 2 TC, oracle tối thiểu: không `5xx`, không xóa bản ghi nào. |

### B. Chuyển đổi trạng thái (State Transitions — 7 kịch bản)

| ID | Tên kịch bản | Chuyển đổi trạng thái | Điều kiện tiên quyết | Hành động / Input | Kết quả mong đợi | Nhãn Audit | Giải thích (ISTQB EP) |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **TC-FR17-21** | Tạo mới mã và kiểm tra xuất hiện trong danh sách | `Not Exists` → `Active` → `Visible` | Admin đã login; mã `LIFE01` chưa tồn tại | Bước 1: `POST /api/admin/coupons` tạo `LIFE01`. Bước 2: `GET /api/coupons` | Bước 1: `200`/`201`. Bước 2: `LIFE01` xuất hiện trong mảng kết quả với đầy đủ thông số đã tạo. | ✅ **VALID** | Transition `Not Exists → Active → Visible`, có bước kiểm chứng. |
| **TC-FR17-22** | Chặn tạo trùng `code` khi mã đang `Active` | `Active` → `Active` (Reject Duplicate) | Mã `SAVE10` (hoặc `LIFE01`) đang tồn tại | Gửi `POST /api/admin/coupons` với `"code":"SAVE10"` | HTTP `400`/`409 Conflict`; thông báo mã giảm giá đã tồn tại, không tạo bản ghi trùng. | ✅ **VALID** | Event tạo trùng ở trạng thái `Active` → từ chối (FR-17: `code` duy nhất). Nên chọn cố định `SAVE10` (seed). |
| **TC-FR17-23** | Chặn tạo trùng `code` khác chữ hoa/thường (`save10`) | `Active` → `Active` (Case-insensitive Duplicate) | Mã `SAVE10` đang tồn tại | Gửi `POST /api/admin/coupons` với `"code":"save10"` | HTTP `400`/`409 Conflict`; không cho phép tạo hai mã chỉ khác hoa/thường gây mơ hồ. | ⚠️ **INCOMPLETE** | FR-17 chỉ nói `code` duy nhất, không quy định không phân biệt hoa/thường → giả định của AI. → Gắn Assumption; cần kiểm tra thêm `apply-coupon` có so khớp case-insensitive không. |
| **TC-FR17-24** | Xóa mã đang `Active` và xác nhận biến mất khỏi danh sách | `Active` → `Deleted` → `Not Visible` | Admin vừa tạo mã `DEL01` có `id = Y` | Bước 1: `DELETE /api/admin/coupons/Y`. Bước 2: `GET /api/coupons` | Bước 1: `200 OK`. Bước 2: `DEL01` (`id = Y`) không còn trong danh sách trả về. | ✅ **VALID** | Transition `Active → Deleted`, có bước kiểm chứng danh sách. |
| **TC-FR17-25** | Xóa lại cùng một mã đã bị xóa (Double Delete) | `Deleted` → `Deleted` (404) | Mã `id = Y` đã bị xóa ở bước trước | Gọi lại `DELETE /api/admin/coupons/Y` lần 2 | HTTP `404 Not Found`; báo mã không tồn tại. | ✅ **VALID** | Event xóa lặp ở trạng thái `Deleted` → `404`. |
| **TC-FR17-26** | Mã sau khi bị xóa không còn áp dụng được tại `POST /api/apply-coupon` | `Deleted` → Unusable in Checkout | Mã `DEL01` đã bị xóa | User gọi `POST /api/apply-coupon` với `"code":"DEL01"` | HTTP `400`/`404`; báo mã giảm giá không tồn tại hoặc không hợp lệ. | ⚠️ **INCOMPLETE** | Thiếu `total_amount`, `user_id` và token user trong request `apply-coupon` → nếu bị từ chối do C3 (ngưỡng) hoặc C4 (đăng nhập) thì không chứng minh được C1 (mã không tồn tại). → Bổ sung token hợp lệ, `total_amount` ≥ `min_order_amount` của `DEL01`; oracle kiểm tra thông điệp "mã không tồn tại". |
| **TC-FR17-27** | Tái tạo mã cùng `code` sau khi mã cũ đã bị xóa | `Deleted` → `Active` (Re-create) | Mã `DEL01` đã bị xóa hoàn toàn | Gửi `POST /api/admin/coupons` tạo lại `"code":"DEL01"` hợp lệ | HTTP `200`/`201`; tạo thành công mã mới với `id` mới. | ✅ **VALID** | Transition `Deleted → Active` (tái tạo cùng `code`). |

### C. Bảo mật (Security — SEC-02, SEC-03, SEC-04, SEC-05 — 8 kịch bản)

| ID | Tên kịch bản | Mã bảo mật | Điều kiện tiên quyết | Request / Payload tấn công | Kết quả mong đợi | Nhãn Audit | Giải thích (ISTQB EP) |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **TC-FR17-28** | Truy cập `GET /api/coupons` không có JWT Token | **SEC-02** | Không gửi header `Authorization` | `GET /api/coupons` | HTTP `401 Unauthorized`; không lộ danh sách mã giảm giá. | ✅ **VALID** | SEC-02 cho `GET /api/coupons` (đặc tả 5.2 yêu cầu header). |
| **TC-FR17-29** | Tạo/Xóa mã (`POST`/`DELETE /api/admin/coupons`) không có JWT Token | **SEC-02** | Không gửi header `Authorization` | `POST /api/admin/coupons` (body hợp lệ) & `DELETE /api/admin/coupons/1` | HTTP `401 Unauthorized` cho cả hai request; dữ liệu không thay đổi. | ⚠️ **INCOMPLETE** | Gộp 2 endpoint (`POST` và `DELETE`) trong 1 TC → khi fail không biết endpoint nào lỗi, khó truy vết. → Tách 2 TC; `DELETE` cần kiểm chứng mã `id = 1` còn tồn tại. |
| **TC-FR17-30** | Leo thang đặc quyền: User thường gọi `GET /api/coupons` | **SEC-03** | Đăng nhập bằng tài khoản `role = 'user'` (`test@eshop.com`) | `GET /api/coupons` kèm `Authorization: Bearer <user_token>` | HTTP `403 Forbidden`; chỉ `role = 'admin'` mới được phép xem toàn bộ danh sách mã. | ✅ **VALID** | SEC-03: user thường xem danh sách mã → `403`. |
| **TC-FR17-31** | Leo thang đặc quyền: User thường gọi `POST /api/admin/coupons` | **SEC-03** | Đăng nhập bằng tài khoản `role = 'user'` | `POST /api/admin/coupons` kèm `<user_token>` và payload tạo mã giảm 99% | HTTP `403 Forbidden`; chặn tạo mã trái phép. | ✅ **VALID** | SEC-03: user thường tạo mã → `403`. |
| **TC-FR17-32** | Leo thang đặc quyền: User thường gọi `DELETE /api/admin/coupons/:id` | **SEC-03** | Đăng nhập bằng tài khoản `role = 'user'` | `DELETE /api/admin/coupons/1` kèm `<user_token>` | HTTP `403 Forbidden`; mã giảm giá `id = 1` vẫn còn nguyên vẹn. | ✅ **VALID** | SEC-03: user thường xóa mã → `403`, có kiểm chứng dữ liệu. |
| **TC-FR17-33** | Gọi `POST /api/admin/coupons` với JWT giả mạo / đã sửa payload `role: admin` | **SEC-02, SEC-03** | Sửa claim `role` thành `"admin"` trong JWT mà không có secret ký lại | `POST /api/admin/coupons` kèm JWT bị chỉnh sửa | HTTP `401`/`403`; xác thực chữ ký JWT thất bại, từ chối truy cập. | ✅ **VALID** | SEC-02/03: sửa claim `role` không ký lại → chữ ký sai. |
| **TC-FR17-34** | SQL Injection trong `code` (`POST`) và `:id` (`DELETE`) | **SEC-05** | Admin đã login | `POST`: `"code":"SQLI'; DROP TABLE coupons;--"` và `DELETE /api/admin/coupons/1 OR 1=1` | Dùng Parameterized Query; không xóa hàng loạt mã giảm giá, không lỗi cú pháp SQLite (`500`). | ⚠️ **INCOMPLETE** | Gộp 2 payload trên 2 endpoint; URL `1 OR 1=1` phải được URL-encode (`1%20OR%201=1`), không nêu; oracle cho `POST` chưa rõ (lưu literal hay từ chối). → Tách 2 TC, thêm bước `GET /api/coupons` kiểm số lượng mã không đổi. |
| **TC-FR17-35** | Stored XSS trong trường `code` của Coupon | **SEC-04** | Admin đã login | `POST /api/admin/coupons` với `"code":"<script>alert(1)</script>"` | Từ chối (`400`, chỉ cho phép ký tự chữ/số/gạch ngang) hoặc escape an toàn khi render ở trang Admin. | ⚠️ **INCOMPLETE** | Oracle "chỉ cho phép chữ/số/gạch ngang" là quy tắc AI tự đặt; phần "escape khi render" là kiểm thử UI, không kiểm chứng được ở tầng API. → Oracle API: response JSON, ghi nhận chuỗi lưu; render chuyển GUI test. |

### D. Kiểm tra cấu trúc phản hồi (Response Schema Validation — 4 kịch bản)

| ID | Tên kịch bản | Mục tiêu kiểm tra | Điều kiện tiên quyết | Request Input | Kết quả mong đợi (Schema & Contract) | Nhãn Audit | Giải thích (ISTQB EP) |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **TC-FR17-36** | Kiểm tra Schema danh sách trả về của `GET /api/coupons` | Array & Item schema match | Admin đã login; hệ thống có các mã mẫu (`SAVE10`, `BIGBUY`...) | `GET /api/coupons` | HTTP `200 OK`, `Content-Type: application/json`; Body là JSON Array; mỗi phần tử có đủ trường đúng kiểu: `id` (int), `code` (string), `type` (`"percent"|"fixed"`), `discount_value` (number), `min_order_amount` (number), `expired_at` (string), `max_uses_per_user` (int). | ✅ **VALID** | Danh sách trường suy từ body tạo mã + bảng mã mẫu FR-09; kiểm tra "có đủ trường" (subset) là hợp lý. Có thể có thêm `is_active` (FR-09 C1). |
| **TC-FR17-37** | Kiểm tra Schema phản hồi khi tạo mã thành công (`POST /api/admin/coupons`) | Create response schema | Admin đã login | Body hợp lệ chuẩn | HTTP `200`/`201`, `Content-Type: application/json`; Body chứa `message` (string) và/hoặc `id` (int > 0) / đối tượng coupon khớp dữ liệu đã gửi. | ⚠️ **INCOMPLETE** | Oracle "`message` và/hoặc `id` / đối tượng coupon" chấp nhận gần như mọi response → không thể fail, không phải schema validation. Đặc tả không định nghĩa response → chạy thử, chốt 1 schema, ghi nhận Spec Gap. |
| **TC-FR17-38** | Kiểm tra Schema phản hồi khi xóa mã thành công (`DELETE /api/admin/coupons/:id`) | Delete response schema | Admin đã login; có mã test `id = Z` | `DELETE /api/admin/coupons/Z` | HTTP `200 OK`, `Content-Type: application/json`; Body trả về JSON có `message` (string xác nhận xóa thành công). | ✅ **VALID** | Schema xóa thành công (`message` string) — hợp lý dù đặc tả không định nghĩa chi tiết. |
| **TC-FR17-39** | Kiểm tra Schema lỗi khi gửi JSON hỏng hoặc body rỗng `{}` | Error schema validation | Admin đã login | `POST /api/admin/coupons` với `{}` hoặc raw JSON lỗi cú pháp | HTTP `400 Bad Request`, `Content-Type: application/json`; Body có trường `error`/`message` (string), không rò rỉ stack trace hay thông tin CSDL. | ⚠️ **INCOMPLETE** | Gộp `{}` và JSON hỏng (2 phân vùng khác nhau). → Tách 2 TC. |
