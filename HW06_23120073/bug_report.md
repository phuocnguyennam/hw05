# Báo Cáo Lỗi (Bug Report) — EShop SUT API Testing (HW06-AI)

- **Sinh viên:** 23120073
- **SUT:** EShop Backend (`http://localhost:3000`)
- **Trang GitHub Issues:** https://github.com/phuocnguyennam/hw05/issues
- **Tổng hợp kết quả:** Từ **77 test case FAIL** (trên tổng 136 TC chính thức), phân tích nguyên nhân gốc (Root Cause Analysis) thu được **12 Bug độc lập** trên 3 API (`FR-01`: 4, `FR-08`: 4, `FR-17`: 4) — bao gồm **3 Bug được phát hiện bổ sung từ bộ Human Extension mà AI bỏ sót** (`EXT-FR01-01`, `EXT-FR08-01`, `EXT-FR08-06`). Toàn bộ 12 Bug đã được báo cáo lên GitHub Issues kèm ảnh chụp minh chứng.

---

## 1. Bảng Tổng Hợp 12 Bugs

| Bug ID | API | Tiêu đề ngắn | Mức độ (Severity) | Số TC Fail | AI Missed? | GitHub Issue |
| :---: | :---: | :--- | :---: | :---: | :---: | :---: |
| **BUG-01** | FR-01 | Lưu mật khẩu plaintext & rò rỉ qua `GET /api/users/me` (SEC-01) | **Critical** | 2 | — | [#1](https://github.com/phuocnguyennam/hw05/issues/1) |
| **BUG-02** | FR-01 | Cho phép đăng ký trùng email (kể cả hoa/thường & khoảng trắng) | **High** | 4 | **Có (`EXT-FR01-01`)** | [#2](https://github.com/phuocnguyennam/hw05/issues/2) |
| **BUG-03** | FR-01 | Thiếu hoàn toàn validation `name`, `email`, `password` khi đăng ký | **High** | 19 | — | [#3](https://github.com/phuocnguyennam/hw05/issues/3) |
| **BUG-04** | Chung | JSON sai cú pháp lộ stack trace Express & không chặn `text/plain` | **Medium** | 4 | — | [#4](https://github.com/phuocnguyennam/hw05/issues/4) |
| **BUG-05** | FR-08 | Price Tampering — Backend tin `total_amount` client & giá ở `/api/cart` | **Critical** | 8 | **Có (`EXT-FR08-01`)** | [#5](https://github.com/phuocnguyennam/hw05/issues/5) |
| **BUG-06** | FR-08 | Không xóa giỏ hàng sau khi checkout thành công (cộng dồn chu kỳ 2) | **High** | 2 | **Có (`EXT-FR08-06`)** | [#6](https://github.com/phuocnguyennam/hw05/issues/6) |
| **BUG-07** | FR-08 | Cho phép checkout khi giỏ hàng trống & không chặn replay | **High** | 2 | — | [#7](https://github.com/phuocnguyennam/hw05/issues/7) |
| **BUG-08** | FR-08 | Thiếu validation trường `shipping_address` khi checkout | **Medium** | 7 | — | [#8](https://github.com/phuocnguyennam/hw05/issues/8) |
| **BUG-09** | FR-17 | Lỗ hổng RBAC (SEC-03) — User thường gọi được cả 3 API Admin Coupon | **Critical** | 3 | — | [#9](https://github.com/phuocnguyennam/hw05/issues/9) |
| **BUG-10** | FR-17 | Thiếu validation mọi tham số khi tạo mã giảm giá (`POST /api/admin/coupons`) | **High** | 19 | — | [#10](https://github.com/phuocnguyennam/hw05/issues/10) |
| **BUG-11** | FR-17 | Trùng mã `SAVE10` trả HTTP `500` (`SQLITE_CONSTRAINT`) & cho tạo trùng `save10` | **Medium** | 2 | — | [#11](https://github.com/phuocnguyennam/hw05/issues/11) |
| **BUG-12** | FR-17 | `DELETE /api/admin/coupons/:id` luôn trả `200 OK` dù ID không tồn tại/đã xóa | **Medium** | 4 | — | [#12](https://github.com/phuocnguyennam/hw05/issues/12) |

---

## 2. Chi Tiết 12 Bugs & Ảnh Chụp Minh Chứng

---

### BUG-01: [FR-01 / SEC-01] Mật khẩu lưu dạng plaintext và bị rò rỉ nguyên văn qua `GET /api/users/me`
- **Severity:** Critical | **Priority:** P0 | **Endpoint:** `POST /api/register`, `GET /api/users/me`
- **GitHub Issue:** [#1 — https://github.com/phuocnguyennam/hw05/issues/1](https://github.com/phuocnguyennam/hw05/issues/1)
- **Test Cases liên quan (2):** `TC-FR01-27a`, `TC-FR01-27b`
- **Các bước tái hiện:**
  1. Gửi `POST /api/register` với `{"name":"Sec01 User","email":"sec01@domain.com","password":"Password123!"}`.
  2. Đăng nhập bằng `POST /api/login` để lấy JWT token.
  3. Gọi `GET /api/users/me` kèm `Authorization: Bearer <token>`.
- **Kết quả mong đợi (SRS SEC-01):** Mật khẩu phải được băm (bcrypt/argon2) trước khi lưu DB và API tuyệt đối không trả trường `password` trong response.
- **Kết quả thực tế:** `GET /api/users/me` trả về toàn bộ bản ghi `SELECT * FROM users` bao gồm `"password": "Password123!"` dưới dạng plaintext.
- **Nguyên nhân gốc:** `backend/server.js` (dòng 22–24) lưu trực tiếp biến `password` không băm, và dòng 113 dùng `SELECT * FROM users` không loại bỏ cột `password`.
- **Ảnh chụp minh chứng:**

![BUG-01 Minh chứng](./Screenshots/Bug_01.png)

---

### BUG-02: [FR-01] Cho phép đăng ký trùng lặp email (kể cả khác hoa/thường và khoảng trắng đầu/cuối) — *Gồm bug AI bỏ sót*
- **Severity:** High | **Priority:** P1 | **Endpoint:** `POST /api/register`
- **GitHub Issue:** [#2 — https://github.com/phuocnguyennam/hw05/issues/2](https://github.com/phuocnguyennam/hw05/issues/2)
- **Test Cases liên quan (4):** `TC-FR01-22`, `TC-FR01-23`, `TC-FR01-38`, **`EXT-FR01-01`** *(Human Extension)*
- **Các bước tái hiện:**
  1. Gửi `POST /api/register` với email seed đã tồn tại `"email": "test@eshop.com"` (hoặc `" test@eshop.com "` ở `EXT-FR01-01`).
- **Kết quả mong đợi (SRS FR-01):** Trả về HTTP `400`/`409 Conflict` vì email phải duy nhất trong hệ thống (và cần trim/chuẩn hóa trước khi kiểm tra).
- **Kết quả thực tế:** Server trả HTTP `200 OK` và tạo thêm bản ghi tài khoản trùng email mới.
- **Nguyên nhân gốc:** `backend/database.js` (dòng 53) khai báo cột `email TEXT` không có ràng buộc `UNIQUE`, và `backend/server.js` không kiểm tra tồn tại email cũng như không `trim().toLowerCase()`.
- **Ảnh chụp minh chứng:**

![BUG-02 Minh chứng](./Screenshots/Bug_02.png)

---

### BUG-03: [FR-01] Thiếu hoàn toàn validation đầu vào cho `name`, `email`, `password`
- **Severity:** High | **Priority:** P1 | **Endpoint:** `POST /api/register`
- **GitHub Issue:** [#3 — https://github.com/phuocnguyennam/hw05/issues/3](https://github.com/phuocnguyennam/hw05/issues/3)
- **Test Cases liên quan (19):** `TC-FR01-04`, `05`, `06`, `07`, `09`, `10`, `11a`, `11b`, `12a`, `12b`, `14`, `15`, `16`, `17`, `18`, `20a`, `20b`, `25` (Step 1), `37`
- **Các bước tái hiện:**
  1. Gửi `POST /api/register` với body `{}` hoặc `{"name":"","email":"testdomain.com","password":"123"}`.
- **Kết quả mong đợi (SRS FR-01):** HTTP `400 Bad Request` kèm thông báo lỗi trường không hợp lệ.
- **Kết quả thực tế:** HTTP `200 OK`, tạo thành công tài khoản với dữ liệu rỗng/sai định dạng/mật khẩu yếu.
- **Nguyên nhân gốc:** Handler `POST /api/register` (`backend/server.js`, dòng 20–30) không có bất kỳ câu lệnh kiểm tra đầu vào nào trước khi `INSERT INTO users`.
- **Ảnh chụp minh chứng:**

![BUG-03a Minh chứng](./Screenshots/Bug_03a.png)
![BUG-03b Minh chứng](./Screenshots/Bug_03b.png)

---

### BUG-04: [Chung / Security Hardening] JSON hỏng cú pháp trả HTML stack trace & không từ chối sai `Content-Type`
- **Severity:** Medium | **Priority:** P2 | **Endpoint:** `POST /api/register`, `POST /api/checkout`, `POST /api/admin/coupons`
- **GitHub Issue:** [#4 — https://github.com/phuocnguyennam/hw05/issues/4](https://github.com/phuocnguyennam/hw05/issues/4)
- **Test Cases liên quan (4):** `TC-FR01-33`, `TC-FR01-34`, `TC-FR08-37b`, `TC-FR17-39b`
- **Các bước tái hiện:**
  1. Gửi `POST /api/register` với `Content-Type: application/json` và raw body `{"name":"A", "email":`.
  2. Hoặc gửi `Content-Type: text/plain` với chuỗi JSON hợp lệ (`TC-FR01-34`).
- **Kết quả mong đợi:** Trả HTTP `400`/`415` dạng JSON gọn gàng, tuyệt đối không rò rỉ stack trace / đường dẫn file server.
- **Kết quả thực tế:** Trả HTML error page mặc định của Express chứa đầy đủ stack trace (hoặc `200 OK` tạo bản ghi `null` với `text/plain`).
- **Nguyên nhân gốc:** `backend/server.js` không cấu hình Error-handling Middleware cho `bodyParser.json()` và không kiểm tra `Content-Type`.
- **Ảnh chụp minh chứng:**

![BUG-04 Minh chứng](./Screenshots/Bug_04.png)

---

### BUG-05: [FR-08 / Critical Security] Lỗ hổng Price Tampering — Backend tin `total_amount` từ client và không tính lại từ giá DB *(Gồm bug AI bỏ sót)*
- **Severity:** Critical | **Priority:** P0 | **Endpoint:** `POST /api/checkout`
- **GitHub Issue:** [#5 — https://github.com/phuocnguyennam/hw05/issues/5](https://github.com/phuocnguyennam/hw05/issues/5)
- **Test Cases liên quan (8):** `TC-FR08-11`, `12`, `13`, `14`, `28`, `29`, `30`, **`EXT-FR08-01`** *(Human Extension)*
- **Các bước tái hiện:**
  1. Đăng nhập user (`test@eshop.com`), thêm SP vào giỏ (`POST /api/cart`).
  2. Gửi `POST /api/checkout` với `{"total_amount": 1, "shipping_address": "123 Le Loi"}` (hoặc `total_amount: 0`, `-500000`, `null`).
  3. Gọi `GET /api/orders/<orderId>` để kiểm tra giá trị đã lưu.
- **Kết quả mong đợi (SRS FR-08):** Backend bắt buộc tự tính lại tổng tiền từ giỏ hàng và giá sản phẩm trong DB; không chấp nhận `total_amount` do client gửi lên.
- **Kết quả thực tế:** Đơn hàng được lưu thẳng với `total_amount = 1`, `0`, `-500000` hoặc `null` đúng như client truyền lên.
- **Nguyên nhân gốc:** `backend/server.js` (dòng 299–303) lấy trực tiếp `req.body.total_amount` chèn vào bảng `orders`, hoàn toàn không đọc `userCarts[userId]` hay bảng `products`.
- **Ảnh chụp minh chứng:**

![BUG-05 Minh chứng](./Screenshots/Bug_05.png)

---

### BUG-06: [FR-08 / State Transition] Không xóa giỏ hàng sau khi checkout thành công *(Gồm bug AI bỏ sót)*
- **Severity:** High | **Priority:** P1 | **Endpoint:** `POST /api/checkout`, `GET /api/cart`
- **GitHub Issue:** [#6 — https://github.com/phuocnguyennam/hw05/issues/6](https://github.com/phuocnguyennam/hw05/issues/6)
- **Test Cases liên quan (2):** `TC-FR08-18`, **`EXT-FR08-06`** *(Human Extension)*
- **Các bước tái hiện:**
  1. Thêm sản phẩm A vào giỏ (`POST /api/cart`).
  2. Thực hiện `POST /api/checkout` thành công (`200 OK`).
  3. Gọi `GET /api/cart` để kiểm tra trạng thái giỏ.
- **Kết quả mong đợi (SRS FR-08):** Sau thanh toán thành công, giỏ hàng phải được xóa sạch (`GET /api/cart` trả về `[]`).
- **Kết quả thực tế:** Giỏ hàng vẫn còn nguyên toàn bộ sản phẩm cũ và tiếp tục cộng dồn khi người dùng thêm sản phẩm ở lần mua sau.
- **Nguyên nhân gốc:** Handler `POST /api/checkout` (`backend/server.js`, dòng 297–309) thiếu dòng `userCarts[userId] = [];` sau khi insert đơn hàng thành công.
- **Ảnh chụp minh chứng:**

![BUG-06 Minh chứng](./Screenshots/Bug_06.png)

---

### BUG-07: [FR-08 / State Transition] Cho phép checkout khi giỏ hàng trống và không chặn Replay / Double Submit
- **Severity:** High | **Priority:** P1 | **Endpoint:** `POST /api/checkout`
- **GitHub Issue:** [#7 — https://github.com/phuocnguyennam/hw05/issues/7](https://github.com/phuocnguyennam/hw05/issues/7)
- **Test Cases liên quan (2):** `TC-FR08-17`, `TC-FR08-19`
- **Các bước tái hiện:**
  1. Đăng nhập tài khoản mới (`userB`, đảm bảo `GET /api/cart` trả về `[]`).
  2. Gửi `POST /api/checkout` với `{"total_amount": 0, "shipping_address": "123 Le Loi, Q1"}`.
- **Kết quả mong đợi (SRS FR-08):** HTTP `400 Bad Request` báo giỏ hàng trống, không tạo đơn hàng mới.
- **Kết quả thực tế:** HTTP `200 OK`, tạo thành công đơn hàng rỗng với `orderId` mới.
- **Nguyên nhân gốc:** `POST /api/checkout` không kiểm tra `!userCarts[userId] || userCarts[userId].length === 0`.
- **Ảnh chụp minh chứng:**

![BUG-07a Minh chứng](./Screenshots/Bug_07a.png)
![BUG-07b Minh chứng](./Screenshots/Bug_07b.png)
![BUG-07c Minh chứng](./Screenshots/Bug_07c.png)

---

### BUG-08: [FR-08] Thiếu validation trường `shipping_address` khi thanh toán
- **Severity:** Medium | **Priority:** P2 | **Endpoint:** `POST /api/checkout`
- **GitHub Issue:** [#8 — https://github.com/phuocnguyennam/hw05/issues/8](https://github.com/phuocnguyennam/hw05/issues/8)
- **Test Cases liên quan (7):** `TC-FR08-06`, `07`, `08`, `09a`, `09b`, `09c`, `37a`
- **Các bước tái hiện:**
  1. User đã đăng nhập gửi `POST /api/checkout` với `{"total_amount": 200000, "shipping_address": ""}` (hoặc bỏ hẳn trường `shipping_address`).
- **Kết quả mong đợi:** HTTP `400 Bad Request` yêu cầu nhập địa chỉ giao hàng hợp lệ.
- **Kết quả thực tế:** HTTP `200 OK`, lưu đơn hàng với địa chỉ rỗng / `null` / số.
- **Nguyên nhân gốc:** `backend/server.js` không kiểm tra kiểu dữ liệu và giá trị rỗng của `req.body.shipping_address`.
- **Ảnh chụp minh chứng:**

![BUG-08a Minh chứng](./Screenshots/Bug_08a.png)
![BUG-08b Minh chứng](./Screenshots/Bug_08b.png)
![BUG-08c Minh chứng](./Screenshots/Bug_08c.png)

---

### BUG-09: [FR-17 / SEC-03 Critical] Lỗ hổng leo thang đặc quyền (RBAC) — User thường thao tác được toàn bộ API Admin Coupon
- **Severity:** Critical | **Priority:** P0 | **Endpoint:** `GET /api/coupons`, `POST /api/admin/coupons`, `DELETE /api/admin/coupons/:id`
- **GitHub Issue:** [#9 — https://github.com/phuocnguyennam/hw05/issues/9](https://github.com/phuocnguyennam/hw05/issues/9)
- **Test Cases liên quan (3):** `TC-FR17-30`, `TC-FR17-31`, `TC-FR17-32`
- **Các bước tái hiện:**
  1. Đăng nhập bằng tài khoản user thường (`test@eshop.com` / `Test1234!`, `role = 'user'`).
  2. Dùng token đó gọi `GET /api/coupons`, `POST /api/admin/coupons` (tạo mã giảm `99%`), và `DELETE /api/admin/coupons/:id`.
- **Kết quả mong đợi (SRS FR-12 & SEC-03):** Tất cả 3 endpoint phải kiểm tra `req.user.role === 'admin'` và trả về **HTTP `403 Forbidden`**.
- **Kết quả thực tế:** Cả 3 endpoint đều trả **HTTP `200 OK`** — user thường tự tạo mã giảm 99% và xóa mã giảm giá của hệ thống.
- **Nguyên nhân gốc:** `backend/server.js` (dòng 356, 457, 483) chỉ gắn middleware `authenticateToken` (kiểm tra có JWT hợp lệ), **không hề có middleware kiểm tra `req.user.role === 'admin'`**.
- **Ảnh chụp minh chứng:**

![BUG-09a Minh chứng](./Screenshots/Bug_09a.png)
![BUG-09b Minh chứng](./Screenshots/Bug_09b.png)
![BUG-09c Minh chứng](./Screenshots/Bug_09c.png)

---

### BUG-10: [FR-17] Thiếu validation mọi tham số khi tạo mã giảm giá (`POST /api/admin/coupons`)
- **Severity:** High | **Priority:** P1 | **Endpoint:** `POST /api/admin/coupons`
- **GitHub Issue:** [#10 — https://github.com/phuocnguyennam/hw05/issues/10](https://github.com/phuocnguyennam/hw05/issues/10)
- **Test Cases liên quan (19):** `TC-FR17-03a`, `03b`, `04`, `05`, `06a`, `06b`, `08`, `09`, `11`, `12`, `14`, `15a`, `15b`, `16`, `17a`, `17b`, `18a`, `18b`, `39a`
- **Các bước tái hiện:**
  1. Admin gửi `POST /api/admin/coupons` với `discount_value: 101` (hoặc `0`, `-15`, `min_order_amount: -1`, `type: "voucher"`, `code: ""`).
- **Kết quả mong đợi (SRS FR-17):** HTTP `400 Bad Request` từ chối dữ liệu vi phạm ràng buộc miền giá trị.
- **Kết quả thực tế:** HTTP `200 OK`, tạo thành công các mã giảm giá vô nghĩa (`discount_value <= 0`, `percent > 100%`, `min_order_amount < 0`, ngày `2025-02-30`).
- **Nguyên nhân gốc:** Handler `POST /api/admin/coupons` (`backend/server.js`, dòng 457–481) không có bất kỳ bước validate đầu vào nào.
- **Ảnh chụp minh chứng:**

![BUG-10a Minh chứng](./Screenshots/Bug_10a.png)
![BUG-10b Minh chứng](./Screenshots/Bug_10b.png)

---

### BUG-11: [FR-17] Tạo trùng `code` trả về HTTP `500` kèm lỗi SQLite thô & cho phép trùng khác hoa/thường
- **Severity:** Medium | **Priority:** P2 | **Endpoint:** `POST /api/admin/coupons`
- **GitHub Issue:** [#11 — https://github.com/phuocnguyennam/hw05/issues/11](https://github.com/phuocnguyennam/hw05/issues/11)
- **Test Cases liên quan (2):** `TC-FR17-22`, `TC-FR17-23`
- **Các bước tái hiện:**
  1. Admin gửi `POST /api/admin/coupons` với `"code": "SAVE10"` (trùng mã seed).
  2. Gửi tiếp với `"code": "save10"` (khác chữ hoa/thường).
- **Kết quả mong đợi (SRS FR-17):** Trả về HTTP `400`/`409 Conflict` với thông báo thân thiện, không lộ tên bảng/cột SQLite; không tạo trùng khác hoa/thường.
- **Kết quả thực tế:** `SAVE10` trả HTTP `500` kèm thông báo lỗi SQLite nội bộ; `save10` lại được tạo thành công với `200 OK`.
- **Nguyên nhân gốc:** `backend/server.js` (dòng 477) bắt mọi lỗi DB và trả thẳng `res.status(500).json({ error: err.message })` thay vì kiểm tra trùng mã trước hoặc ánh xạ mã lỗi `SQLITE_CONSTRAINT` sang `409`.
- **Ảnh chụp minh chứng:**

![BUG-11 Minh chứng](./Screenshots/Bug_11.png)

---

### BUG-12: [FR-17 / State Transition] `DELETE /api/admin/coupons/:id` luôn trả `200 OK` kể cả khi ID không tồn tại hoặc đã bị xóa
- **Severity:** Medium | **Priority:** P2 | **Endpoint:** `DELETE /api/admin/coupons/:id`
- **GitHub Issue:** [#12 — https://github.com/phuocnguyennam/hw05/issues/12](https://github.com/phuocnguyennam/hw05/issues/12)
- **Test Cases liên quan (4):** `TC-FR17-19`, `TC-FR17-20a`, `TC-FR17-20b`, `TC-FR17-25`
- **Các bước tái hiện:**
  1. Admin gọi `DELETE /api/admin/coupons/999999` (ID không tồn tại) hoặc gọi xóa 2 lần liên tiếp cùng 1 mã vừa tạo.
- **Kết quả mong đợi:** HTTP `404 Not Found` (với ID không tồn tại / đã xóa) hoặc `400 Bad Request` (với `:id` là chuỗi `abc` / âm `-5`).
- **Kết quả thực tế:** Luôn trả HTTP `200 OK` `{"message": "Coupon deleted"}` dù `this.changes === 0`.
- **Nguyên nhân gốc:** `backend/server.js` (dòng 484–487) không kiểm tra `this.changes === 0` sau câu lệnh `DELETE FROM coupons WHERE id = ?`.
- **Ảnh chụp minh chứng:**

![BUG-12 Minh chứng](./Screenshots/Bug_12.png)
