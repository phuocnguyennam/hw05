# Báo Cáo Lỗi (Bug Report) — EShop SUT Automation Testing (HW04-AI)

- **Sinh viên:** 23120073
- **SUT:** EShop (`http://localhost:5173`, `http://localhost:5174`, `http://localhost:3000`)
- **Trang GitHub Issues:** https://github.com/phuocnguyennam/hw05/issues
- **Trình duyệt kiểm chứng:** Google Chrome, Microsoft Edge, Mozilla Firefox (cả 13 bug đều tái hiện nhất quán trên **3/3 trình duyệt**)
- **Tổng số bug phát hiện:** **13 bug độc lập** (`FR-02`: 4 bug, `FR-08`: 6 bug, `FR-14`: 3 bug), truy vết từ **18 test case FAIL / trình duyệt** (54 lượt fail trên tổng 120 lượt thực thi test case qua 9 browser runs). Toàn bộ 13 bug đã được báo cáo lên GitHub Issues (`#13`–`#25`) kèm ảnh chụp minh chứng trong thư mục `Screenshots/`.

---

## 1. Bảng Tổng Hợp 13 Bugs

| Bug ID | Feature | Tiêu đề ngắn | Mức độ | Số TC Fail / browser | Trình duyệt tái hiện | GitHub Issue |
| :---: | :---: | :--- | :---: | :---: | :---: | :---: |
| **BUG-01** | FR-02 | Bộ đếm đăng nhập sai tăng `+2` thay vì `+1`, khóa tài khoản sau 2 lần sai | **High** | 2 (`TC-FR02-06`, `10`) | Chrome, Edge, Firefox | [#13](https://github.com/phuocnguyennam/hw05/issues/13) |
| **BUG-02** | FR-02 | Thời gian khóa tài khoản là 180 giây thay vì 30 giây theo đặc tả | **Medium** | 1 (`TC-FR02-09`) | Chrome, Edge, Firefox | [#14](https://github.com/phuocnguyennam/hw05/issues/14) |
| **BUG-03** | FR-02 | Ô Email và Mật khẩu đều dùng `type="text"` thay vì `email` và `password` | **High** | 3 (`TC-FR02-05`, `12`, `13`) | Chrome, Edge, Firefox | [#15](https://github.com/phuocnguyennam/hw05/issues/15) |
| **BUG-04** | FR-02 | Thông báo lỗi đăng nhập nằm bên dưới nút Submit thay vì phía trên | **Low** | 1 (`TC-FR02-14`) | Chrome, Edge, Firefox | [#16](https://github.com/phuocnguyennam/hw05/issues/16) |
| **BUG-05** | FR-08 | Tổng tiền thanh toán cho phép người dùng chỉnh sửa trực tiếp trên UI | **High** | 1 (`TC-FR08-06`) | Chrome, Edge, Firefox | [#17](https://github.com/phuocnguyennam/hw05/issues/17) |
| **BUG-06** | FR-08 | Lỗ hổng Price Tampering — Backend lưu `total_amount` do client gửi | **Critical** | 1 (`TC-FR08-08`) | Chrome, Edge, Firefox | [#18](https://github.com/phuocnguyennam/hw05/issues/18) |
| **BUG-07** | FR-08 | Không xóa giỏ hàng sau khi thanh toán thành công | **High** | 1 (`TC-FR08-09`) | Chrome, Edge, Firefox | [#19](https://github.com/phuocnguyennam/hw05/issues/19) |
| **BUG-08** | FR-08 | Trang Thanh toán (`/checkout`) thiếu Breadcrumb điều hướng | **Low** | 1 (`TC-FR08-10`) | Chrome, Edge, Firefox | [#20](https://github.com/phuocnguyennam/hw05/issues/20) |
| **BUG-09** | FR-08 | Trang Thanh toán thiếu thẻ `<h1>` (0 thẻ `<h1>` thay vì đúng 1) | **Low** | 1 (`TC-FR08-12`) | Chrome, Edge, Firefox | [#21](https://github.com/phuocnguyennam/hw05/issues/21) |
| **BUG-10** | FR-08 | Nút "Xác Nhận Thanh Toán" dùng màu xanh lá thay vì màu xanh dương | **Low** | 1 (`TC-FR08-13`) | Chrome, Edge, Firefox | [#22](https://github.com/phuocnguyennam/hw05/issues/22) |
| **BUG-11** | FR-14 | Cho phép thêm danh mục với tên rỗng (`""`) và chỉ có khoảng trắng | **High** | 2 (`TC-FR14-02`, `03`) | Chrome, Edge, Firefox | [#23](https://github.com/phuocnguyennam/hw05/issues/23) |
| **BUG-12** | FR-14 | Lỗ hổng RBAC — User thường gọi được `POST` và `DELETE /api/categories` | **Critical** | 2 (`TC-FR14-10`, `11`) | Chrome, Edge, Firefox | [#24](https://github.com/phuocnguyennam/hw05/issues/24) |
| **BUG-13** | FR-14 | Form thêm danh mục thiếu nhãn `<label>` kèm ký hiệu bắt buộc `*` | **Low** | 1 (`TC-FR14-12`) | Chrome, Edge, Firefox | [#25](https://github.com/phuocnguyennam/hw05/issues/25) |

---

## 2. Chi Tiết 13 Bugs & Ảnh Chụp Minh Chứng

---

### BUG-01: `[HW04][FR-02]` Bộ đếm đăng nhập sai tăng +2 thay vì +1, khóa tài khoản sau 2 lần sai
- **Severity:** High | **Priority:** P1 | **Feature:** FR-02
- **Test Cases liên quan:** `TC-FR02-06`, `TC-FR02-10`
- **Trình duyệt tái hiện:** Chrome, Edge, Firefox
- **GitHub Issue:** [#13 — https://github.com/phuocnguyennam/hw05/issues/13](https://github.com/phuocnguyennam/hw05/issues/13)
- **Các bước tái hiện:**
  1. Tạo một tài khoản hợp lệ mới (chưa có lịch sử đăng nhập sai).
  2. Mở `http://localhost:5173/login`, nhập đúng email và mật khẩu sai lần 1 → bấm đăng nhập.
  3. Nhập đúng email và mật khẩu sai lần 2 → bấm đăng nhập.
  4. Nhập đúng email và mật khẩu **đúng** ở lần 3 → bấm đăng nhập.
- **Kết quả mong đợi (theo `README.md` FR-02 dòng 41–42):** Sau mỗi lần sai bộ đếm tăng đúng 1 đơn vị; chỉ khóa khi sai từ 3 lần trở lên liên tiếp. Do đó sau 2 lần sai, lần 3 nhập đúng phải đăng nhập thành công (`HTTP 200`).
- **Kết quả thực tế:** Lần 3 bị từ chối với `HTTP 403` (`Tài khoản đã bị khóa. Vui lòng thử lại sau.`).
- **Nguyên nhân gốc:** `backend/server.js:54` tính `const newAttempts = user.login_attempts + 2;` nên sau 2 lần sai `newAttempts = 4 >= 3` đã kích hoạt khóa.
- **Ảnh chụp minh chứng:**

![BUG-01 minh chứng](Screenshots/Screenshot%202026-12-12%20230018.png)

---

### BUG-02: `[HW04][FR-02]` Thời gian khóa tài khoản là 180 giây thay vì 30 giây theo đặc tả
- **Severity:** Medium | **Priority:** P2 | **Feature:** FR-02
- **Test Cases liên quan:** `TC-FR02-09`
- **Trình duyệt tái hiện:** Chrome, Edge, Firefox
- **GitHub Issue:** [#14 — https://github.com/phuocnguyennam/hw05/issues/14](https://github.com/phuocnguyennam/hw05/issues/14)
- **Các bước tái hiện:**
  1. Đăng nhập sai 3 lần liên tiếp bằng một tài khoản hợp lệ để kích hoạt trạng thái khóa.
  2. Chờ 32 giây (> 30 giây theo đặc tả).
  3. Đăng nhập lại bằng đúng email và mật khẩu.
- **Kết quả mong đợi (theo `README.md` FR-02 dòng 42):** Tài khoản chỉ bị khóa tạm 30 giây; sau ≥ 30 giây phải đăng nhập thành công (`HTTP 200`).
- **Kết quả thực tế:** Sau 32 giây, hệ thống vẫn trả về `HTTP 403` và giữ trạng thái khóa.
- **Nguyên nhân gốc:** `backend/server.js:57` đặt `lockedUntil = new Date(Date.now() + 180000).toISOString();` (180 giây = 3 phút thay vì `30000` ms).
- **Ảnh chụp minh chứng:**

![BUG-02 minh chứng](Screenshots/Screenshot%202026-12-12%20230319.png)

---

### BUG-03: `[HW04][FR-02]` Ô Email và ô Mật khẩu đều dùng `type="text"` thay vì `type="email"` và `type="password"`
- **Severity:** High | **Priority:** P1 | **Feature:** FR-02, FR-22
- **Test Cases liên quan:** `TC-FR02-05`, `TC-FR02-12`, `TC-FR02-13`
- **Trình duyệt tái hiện:** Chrome, Edge, Firefox
- **GitHub Issue:** [#15 — https://github.com/phuocnguyennam/hw05/issues/15](https://github.com/phuocnguyennam/hw05/issues/15)
- **Các bước tái hiện:**
  1. Mở `http://localhost:5173/login`.
  2. Kiểm tra thuộc tính `type` của ô nhập Email và ô nhập Mật khẩu.
  3. Nhập email sai định dạng `test.eshop.com` và mật khẩu `Test1234!`, sau đó bấm nút đăng nhập.
- **Kết quả mong đợi (theo `README.md` FR-02 dòng 44, FR-22 dòng 253–254):** Ô Email dùng `type="email"` (validate HTML5 chặn định dạng sai trước khi gửi request); ô Mật khẩu dùng `type="password"` (ẩn ký tự).
- **Kết quả thực tế:** Cả hai ô đều có `type="text"`. Mật khẩu hiển thị rõ dạng chữ thường trên màn hình; email sai định dạng `test.eshop.com` không bị trình duyệt chặn (`validity.valid === true`) và vẫn gửi request `POST /api/login`.
- **Nguyên nhân gốc:** `frontend-web/src/pages/Login.jsx:30` và `Login.jsx:40` đều khai báo `type="text"`.
- **Ảnh chụp minh chứng:**

![BUG-03 minh chứng](Screenshots/Screenshot%202026-12-12%20230621.png)

---

### BUG-04: `[HW04][FR-02]` Thông báo lỗi đăng nhập hiển thị bên dưới nút Submit thay vì phía trên
- **Severity:** Low | **Priority:** P3 | **Feature:** FR-02, FR-22
- **Test Cases liên quan:** `TC-FR02-14`
- **Trình duyệt tái hiện:** Chrome, Edge, Firefox
- **GitHub Issue:** [#16 — https://github.com/phuocnguyennam/hw05/issues/16](https://github.com/phuocnguyennam/hw05/issues/16)
- **Các bước tái hiện:**
  1. Mở `http://localhost:5173/login`.
  2. Nhập email đã đăng ký và mật khẩu sai, bấm nút `Sign In`.
  3. Quan sát vị trí khối thông báo lỗi `Đăng nhập thất bại. Vui lòng kiểm tra lại.` so với nút submit.
- **Kết quả mong đợi (theo `README.md` FR-22 dòng 255):** Thông báo lỗi phải xuất hiện **phía trên** nút submit.
- **Kết quả thực tế:** Thông báo lỗi xuất hiện **bên dưới** nút submit (đo `boundingBox`: cạnh dưới thông báo lỗi `y = 565` > cạnh trên nút submit `y = 425`).
- **Nguyên nhân gốc:** `frontend-web/src/pages/Login.jsx:66` đặt `{error && ...}` sau thẻ đóng `</form>`.
- **Ảnh chụp minh chứng:**

![BUG-04 minh chứng](Screenshots/Screenshot%202026-12-12%20230821.png)

---

### BUG-05: `[HW04][FR-08]` Tổng tiền thanh toán trên trang Checkout cho phép người dùng chỉnh sửa trực tiếp
- **Severity:** High | **Priority:** P1 | **Feature:** FR-08
- **Test Cases liên quan:** `TC-FR08-06`
- **Trình duyệt tái hiện:** Chrome, Edge, Firefox
- **GitHub Issue:** [#17 — https://github.com/phuocnguyennam/hw05/issues/17](https://github.com/phuocnguyennam/hw05/issues/17)
- **Các bước tái hiện:**
  1. Đăng nhập tài khoản user, thêm 1 sản phẩm vào giỏ hàng, mở trang `/checkout`.
  2. Click vào ô "Tổng tiền thanh toán (VND)" và thử nhập giá trị mới (ví dụ `1000`).
- **Kết quả mong đợi (theo `README.md` FR-08 dòng 105):** Tổng tiền thanh toán được tính tự động từ giỏ hàng và **không cho phép người dùng chỉnh sửa trực tiếp**.
- **Kết quả thực tế:** Ô tổng tiền là `<input type="number">` có thể chỉnh sửa trực tiếp (`isEditable() === true`), cho phép thay đổi tổng tiền hiển thị và giá trị gửi lên API.
- **Nguyên nhân gốc:** `frontend-web/src/pages/Checkout.jsx:93-102` dùng `<input type="number" value={editableTotal} onChange={...} />` không có thuộc tính `readOnly`/`disabled`.
- **Ảnh chụp minh chứng:**

![BUG-05 minh chứng](Screenshots/Screenshot%202026-12-12%20231024.png)

---

### BUG-06: `[HW04][FR-08]` Lỗ hổng Price Tampering — Backend tin `total_amount` do client gửi thay vì tự tính lại
- **Severity:** Critical | **Priority:** P0 | **Feature:** FR-08
- **Test Cases liên quan:** `TC-FR08-08`
- **Trình duyệt tái hiện:** Chrome, Edge, Firefox
- **GitHub Issue:** [#18 — https://github.com/phuocnguyennam/hw05/issues/18](https://github.com/phuocnguyennam/hw05/issues/18)
- **Các bước tái hiện:**
  1. Đăng nhập, thêm sản phẩm ID 5 (giá `4.000.000 ₫`) vào giỏ hàng và vào `/checkout`.
  2. Chặn request `POST /api/checkout` (hoặc sửa ô tổng tiền trên UI) để gửi `total_amount: 1`.
  3. Gọi `GET /api/orders/my-orders` kiểm tra `total_amount` của đơn hàng vừa tạo.
- **Kết quả mong đợi (theo `README.md` FR-08 dòng 107):** Backend phải tự tính lại tổng tiền từ giỏ hàng/CSDL (`4000000`), không chấp nhận `total_amount` từ client.
- **Kết quả thực tế:** Backend trả về `HTTP 200` và lưu đơn hàng với `total_amount = 1`.
- **Nguyên nhân gốc:** `backend/server.js:299-303` lấy trực tiếp `total_amount` từ `req.body` để `INSERT INTO orders`.
- **Ảnh chụp minh chứng:**

![BUG-06 minh chứng](Screenshots/Screenshot%202026-12-12%20231133.png)

---

### BUG-07: `[HW04][FR-08]` Giỏ hàng không được xóa sau khi thanh toán thành công
- **Severity:** High | **Priority:** P1 | **Feature:** FR-08
- **Test Cases liên quan:** `TC-FR08-09`
- **Trình duyệt tái hiện:** Chrome, Edge, Firefox
- **GitHub Issue:** [#19 — https://github.com/phuocnguyennam/hw05/issues/19](https://github.com/phuocnguyennam/hw05/issues/19)
- **Các bước tái hiện:**
  1. Đăng nhập, thêm 1 sản phẩm vào giỏ hàng, vào `/checkout` và bấm "Xác Nhận Thanh Toán".
  2. Sau khi thấy màn hình "Thanh toán thành công!", click vào liên kết "Giỏ hàng" trên thanh điều hướng.
- **Kết quả mong đợi (theo `README.md` FR-08 dòng 108):** Sau khi thanh toán thành công, giỏ hàng phải được xóa trống ("Giỏ hàng của bạn đang trống").
- **Kết quả thực tế:** Sản phẩm vừa mua vẫn còn nguyên trong giỏ hàng.
- **Nguyên nhân gốc:** `frontend-web/src/pages/Checkout.jsx:8` lấy hàm `clearCart` từ `useCart()` nhưng không gọi `clearCart()` khi checkout thành công (dòng 61).
- **Ảnh chụp minh chứng:**

![BUG-07 minh chứng](Screenshots/Screenshot%202026-12-12%20231253.png)

---

### BUG-08: `[HW04][FR-08]` Trang Thanh toán (`/checkout`) thiếu Breadcrumb điều hướng
- **Severity:** Low | **Priority:** P3 | **Feature:** FR-08, FR-23
- **Test Cases liên quan:** `TC-FR08-10`
- **Trình duyệt tái hiện:** Chrome, Edge, Firefox
- **GitHub Issue:** [#20 — https://github.com/phuocnguyennam/hw05/issues/20](https://github.com/phuocnguyennam/hw05/issues/20)
- **Các bước tái hiện:**
  1. Đăng nhập, thêm sản phẩm vào giỏ và truy cập `/checkout`.
  2. Kiểm tra sự hiện diện của thành phần Breadcrumb.
- **Kết quả mong đợi (theo `README.md` FR-23 dòng 263):** Breadcrumb bắt buộc có ở các trang con (Giỏ hàng, Thanh toán, Chi tiết sản phẩm).
- **Kết quả thực tế:** Không có bất kỳ thanh Breadcrumb nào trên trang `/checkout`.
- **Nguyên nhân gốc:** `frontend-web/src/pages/Checkout.jsx` không triển khai component Breadcrumb.
- **Ảnh chụp minh chứng:**

![BUG-08 minh chứng](Screenshots/Screenshot%202026-12-12%20231351.png)

---

### BUG-09: `[HW04][FR-08]` Trang Thanh toán thiếu thẻ `<h1>` (có 0 thẻ `<h1>` thay vì đúng 1)
- **Severity:** Low | **Priority:** P3 | **Feature:** FR-08, FR-21
- **Test Cases liên quan:** `TC-FR08-12`
- **Trình duyệt tái hiện:** Chrome, Edge, Firefox
- **GitHub Issue:** [#21 — https://github.com/phuocnguyennam/hw05/issues/21](https://github.com/phuocnguyennam/hw05/issues/21)
- **Các bước tái hiện:**
  1. Truy cập trang `/checkout`.
  2. Kiểm tra số lượng thẻ `<h1>` trong DOM.
- **Kết quả mong đợi (theo `README.md` FR-21 dòng 247):** Mỗi trang có đúng 1 thẻ `<h1>` mô tả nội dung trang.
- **Kết quả thực tế:** Trang `/checkout` có **0 thẻ `<h1>`** (tiêu đề "Xác Nhận Đơn Hàng" dùng thẻ `<h2>`).
- **Nguyên nhân gốc:** `frontend-web/src/pages/Checkout.jsx:80` dùng `<h2 className="text-2xl font-bold mb-6">Xác Nhận Đơn Hàng</h2>`.
- **Ảnh chụp minh chứng:**

![BUG-09 minh chứng](Screenshots/Screenshot%202026-12-12%20231501.png)

---

### BUG-10: `[HW04][FR-08]` Nút "Xác Nhận Thanh Toán" dùng màu xanh lá thay vì màu xanh dương
- **Severity:** Low | **Priority:** P3 | **Feature:** FR-08, FR-21
- **Test Cases liên quan:** `TC-FR08-13`
- **Trình duyệt tái hiện:** Chrome, Edge, Firefox
- **GitHub Issue:** [#22 — https://github.com/phuocnguyennam/hw05/issues/22](https://github.com/phuocnguyennam/hw05/issues/22)
- **Các bước tái hiện:**
  1. Truy cập trang `/checkout` khi giỏ có sản phẩm.
  2. Kiểm tra màu nền của nút "Xác Nhận Thanh Toán".
- **Kết quả mong đợi (theo `README.md` FR-21 dòng 245):** Các nút hành động tích cực (Submit, Mua hàng) dùng màu xanh dương.
- **Kết quả thực tế:** Nút "Xác Nhận Thanh Toán" có màu xanh lá (`rgb(22, 163, 74)`).
- **Nguyên nhân gốc:** `frontend-web/src/pages/Checkout.jsx:145` sử dụng class `bg-green-600 hover:bg-green-700`.
- **Ảnh chụp minh chứng:**

![BUG-10 minh chứng](Screenshots/Screenshot%202026-12-12%20231602.png)

---

### BUG-11: `[HW04][FR-14]` Cho phép thêm danh mục với tên rỗng (`""`) và tên chỉ có khoảng trắng (`"     "`)
- **Severity:** High | **Priority:** P1 | **Feature:** FR-14
- **Test Cases liên quan:** `TC-FR14-02`, `TC-FR14-03`
- **Trình duyệt tái hiện:** Chrome, Edge, Firefox
- **GitHub Issue:** [#23 — https://github.com/phuocnguyennam/hw05/issues/23](https://github.com/phuocnguyennam/hw05/issues/23)
- **Các bước tái hiện:**
  1. Đăng nhập Web Admin (`http://localhost:5174`) bằng `admin@eshop.com` / `Admin123!`, mở tab **Danh mục**.
  2. Để trống ô "Tên danh mục mới" (hoặc nhập `"     "`), sau đó bấm **Thêm mới**.
- **Kết quả mong đợi (theo `README.md` FR-14 dòng 189):** Tên danh mục là bắt buộc, không được để trống; hệ thống phải từ chối (chặn trên UI hoặc trả HTTP 400) và không thêm dòng mới.
- **Kết quả thực tế:** API `POST /api/categories` trả về `HTTP 200`, chèn thành công bản ghi danh mục có tên rỗng / khoảng trắng vào CSDL và hiển thị thêm dòng trống trên bảng.
- **Nguyên nhân gốc:** `frontend-admin/src/App.jsx:298-304` không validate trước khi gửi, và `backend/server.js:249-255` không kiểm tra `!name || !name.trim()`.
- **Ảnh chụp minh chứng:**

![BUG-11 minh chứng](Screenshots/Screenshot%202026-12-12%20231708.png)

---

### BUG-12: `[HW04][FR-14]` Lỗ hổng RBAC — Tài khoản `user` thường gọi được `POST /api/categories` và `DELETE /api/categories/:id`
- **Severity:** Critical | **Priority:** P0 | **Feature:** FR-14, FR-12, SEC-03
- **Test Cases liên quan:** `TC-FR14-10`, `TC-FR14-11`
- **Trình duyệt tái hiện:** Chrome, Edge, Firefox
- **GitHub Issue:** [#24 — https://github.com/phuocnguyennam/hw05/issues/24](https://github.com/phuocnguyennam/hw05/issues/24)
- **Các bước tái hiện:**
  1. Đăng ký và đăng nhập bằng một tài khoản `role = 'user'` để lấy JWT token.
  2. Gửi `POST /api/categories` kèm `Authorization: Bearer <userToken>` và body `{"name":"Unauthorized Cat"}`.
  3. Gửi `DELETE /api/categories/:id` kèm `Authorization: Bearer <userToken>`.
- **Kết quả mong đợi (theo `README.md` FR-12 dòng 177–179, SEC-03 dòng 280):** Cả hai request phải bị từ chối với HTTP `401` hoặc `403` vì token không có `role = 'admin'`.
- **Kết quả thực tế:** Cả hai request đều trả về `HTTP 200`, cho phép user thường tự ý thêm và xóa danh mục sản phẩm.
- **Nguyên nhân gốc:** `backend/server.js:249` và `server.js:269` chỉ gắn `authenticateToken` (xác thực chữ ký JWT) mà không kiểm tra `req.user.role === 'admin'`.
- **Ảnh chụp minh chứng:**

![BUG-12 minh chứng](Screenshots/Screenshot%202026-12-12%20231809.png)

---

### BUG-13: `[HW04][FR-14]` Form thêm danh mục thiếu nhãn `<label>` kèm ký hiệu bắt buộc `*`
- **Severity:** Low | **Priority:** P3 | **Feature:** FR-14, FR-22
- **Test Cases liên quan:** `TC-FR14-12`
- **Trình duyệt tái hiện:** Chrome, Edge, Firefox
- **GitHub Issue:** [#25 — https://github.com/phuocnguyennam/hw05/issues/25](https://github.com/phuocnguyennam/hw05/issues/25)
- **Các bước tái hiện:**
  1. Đăng nhập Web Admin (`http://localhost:5174`), mở tab **Danh mục**.
  2. Kiểm tra nhãn của ô nhập "Tên danh mục mới".
- **Kết quả mong đợi (theo `README.md` FR-22 dòng 252):** Tất cả trường bắt buộc phải có ký hiệu `*` bên cạnh nhãn.
- **Kết quả thực tế:** Form thêm danh mục không có thẻ `<label>` và không có ký hiệu `*` (chỉ có thuộc tính `placeholder`).
- **Nguyên nhân gốc:** `frontend-admin/src/App.jsx:297-308` chỉ render `<input placeholder="Tên danh mục mới" />` mà không có `<label>`.
- **Ảnh chụp minh chứng:**

![BUG-13 minh chứng](Screenshots/Screenshot%202026-12-12%20231919.png)
