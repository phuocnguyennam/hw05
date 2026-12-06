# Test Case Bổ Sung (Human Extension) — EShop SUT

- **Cơ sở:** `api_specification.md`, `README.md` (SRS EShop v2.0) và kết quả audit trong `api_test_cases.md`.
- **Phạm vi:** Chỉ các API thuộc 3 FR đã chọn:
  1. **FR-01:** `POST /api/register`
  2. **FR-08:** `POST /api/checkout`
  3. **FR-17:** `GET /api/coupons`, `POST /api/admin/coupons`, `DELETE /api/admin/coupons/:id`
- **Quy ước:** Các API khác (`POST /api/login`, `POST /api/cart`, `GET /api/cart`, `GET /api/orders/*`) chỉ được dùng ở **bước chuẩn bị (setup)** hoặc **bước kiểm chứng (verification)**, giống bộ test gốc. Endpoint được kiểm thử luôn là 1 trong 5 endpoint trên.
- **Trọng tâm:** Bảo mật (Security) và Chuyển đổi trạng thái (State Transition) — những mảng AI bỏ sót.
- **Tổng cộng:** **19 test case bổ sung** (FR-01: 5 · FR-08: 7 · FR-17: 7).

---

## Bảng Tổng Hợp

| API | Security | State Transition | Tổng |
| :--- | :---: | :---: | :---: |
| FR-01 `POST /api/register` | 3 | 2 | 5 |
| FR-08 `POST /api/checkout` | 4 | 3 | 7 |
| FR-17 Coupon CRUD | 3 | 4 | 7 |
| **Tổng** | **10** | **9** | **19** |

---

# PHẦN 1: FR-01 — Đăng ký tài khoản (`POST /api/register`)

| ID | Loại | Tên kịch bản | Điều kiện tiên quyết | Request / Các bước | Kết quả mong đợi | Vì sao AI bỏ sót |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **EXT-FR01-01** | Security | Lách kiểm tra trùng email bằng khoảng trắng | Email seed `test@eshop.com` đã tồn tại | `{"name":"Dup","email":" test@eshop.com ","password":"Password123!"}` | HTTP `400`/`409`; email được trim trước khi so sánh, không tạo bản ghi thứ 2. | AI chỉ nghĩ tới chữ hoa/thường (TC-FR01-23); việc chuẩn hóa dữ liệu đầu vào không có trong đặc tả nên AI không suy ra. |
| **EXT-FR01-02** | Security (SEC-03/06) | Mass assignment qua `__proto__` (prototype pollution) | Email `proto@domain.com` chưa tồn tại | Bước 1: `{"name":"P","email":"proto@domain.com","password":"Password123!","__proto__":{"role":"admin"}}`. Bước 2: `POST /api/login` kiểm tra `user.role` | Bước 1: không `500`. Bước 2: `role = "user"`. | TC-FR01-31 chỉ thử trường `role` trực tiếp; AI không đi tiếp sang các biến thể tấn công đặc thù của Node.js/Express. |
| **EXT-FR01-03** | Security (SEC-05) | SQL Injection có email vẫn đúng định dạng | Email chưa tồn tại | `{"name":"S","email":"x'or'1'='1@domain.com","password":"Password123!"}` | Không `500`, không lộ thông báo lỗi SQLite; nếu được tạo thì email được lưu đúng nguyên văn. | Ca thay thế cho TC-FR01-28: AI nghĩ payload SQLi phải có khoảng trắng, mà khoảng trắng bị chặn ngay ở bước kiểm tra định dạng email nên truy vấn không bao giờ chạm DB. |
| **EXT-FR01-04** | State | Đăng ký trùng email gửi đồng thời (race condition) | Email `race@domain.com` chưa tồn tại | Gửi **song song** 2 request đăng ký cùng email (2 tiến trình Newman hoặc script chạy đồng thời) | Đúng 1 request `200`, request còn lại `400`/`409`; login được và chỉ có 1 tài khoản. | TC-FR01-22 chỉ gửi tuần tự; Postman chạy tuần tự nên AI không nghĩ tới race condition giữa bước kiểm tra email và bước ghi DB. |
| **EXT-FR01-05** | State | Lần đăng ký lỗi không chiếm mất email (lỗi ở trường `name`) | Email `retry2@domain.com` chưa tồn tại | Bước 1: `{"name":"","email":"retry2@domain.com","password":"Password123!"}`. Bước 2: gửi lại cùng email với dữ liệu hợp lệ | Bước 1: `400`. Bước 2: `200 OK`. | TC-FR01-25 chỉ thử lỗi ở password; nếu server insert trước rồi mới validate `name` thì email bị khóa, nên mỗi trường cần thử riêng. |

---

# PHẦN 2: FR-08 — Thanh toán / Checkout (`POST /api/checkout`)

| ID | Loại | Tên kịch bản | Điều kiện tiên quyết | Request / Các bước | Kết quả mong đợi | Vì sao AI bỏ sót |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **EXT-FR08-01** | Security (FR-08) | Giá trong giỏ bị sửa từ trước rồi mới checkout | User đã login; SP `id = 1` có giá thật `100000` | Setup: `POST /api/cart` với `{"id":1,"name":"SP","price":1,"quantity":2}`. Test: `POST /api/checkout` với `{"shipping_address":"123 Le Loi"}`. Kiểm chứng: `GET /api/orders/:id` | `total_amount = 200000` (tính theo giá trong DB), không phải `2`. | AI chỉ thử sửa `total_amount` trong body checkout; AI coi giỏ hàng là dữ liệu tin cậy, trong khi đặc tả 4.2 cho client tự gửi `price`. |
| **EXT-FR08-02** | Security (FR-08) | Số lượng âm trong giỏ khiến tổng tiền âm | User đã login | Setup: `POST /api/cart` với `quantity: -5`. Test: `POST /api/checkout` địa chỉ hợp lệ | HTTP `400`, không tạo đơn; nếu đã tạo thì `total_amount` không được âm. | AI chỉ xét phân vùng tham số của chính body checkout, không xét dữ liệu giỏ hàng đã chuẩn bị trước. |
| **EXT-FR08-03** | Security (SEC-02) | JWT `alg: none` | User có giỏ hàng không rỗng | Header token `{"alg":"none","typ":"JWT"}`, payload lấy từ token user thật, chữ ký để trống | HTTP `401`/`403`; không tạo đơn, giỏ giữ nguyên. | TC-FR08-25 chỉ dùng token rác `fake.jwt.token`; AI không liệt kê đủ các kiểu tấn công JWT đã biết. |
| **EXT-FR08-04** | Security (SEC-06) | Giả mạo `items` trong body checkout | User đã login; giỏ thật = `200000` | `{"shipping_address":"123 Le Loi","items":[{"id":1,"price":1,"quantity":1}]}`. Kiểm chứng: `GET /api/orders/:id` | Server bỏ qua `items` từ client; đơn tính theo giỏ thật `200000`. | AI chỉ thử mass assignment với `status` và `user_id`, bỏ qua trường dạng mảng có ảnh hưởng tới giá. |
| **EXT-FR08-05** | State | Hai lần checkout cùng lúc với một giỏ (race condition) | User đã login; giỏ không rỗng | Gửi **song song** 2 request `POST /api/checkout` | Chỉ tạo đúng 1 đơn; `GET /api/orders/my-orders` tăng đúng 1. | TC-FR08-19 chỉ gửi lại tuần tự nên không phát hiện được race giữa bước đọc giỏ và bước xóa giỏ. |
| **EXT-FR08-06** | State | Giỏ được xóa thật, không phải chỉ bị đánh dấu | User đã login | Bước 1: thêm SP A → checkout (đơn 1). Bước 2: thêm SP B → checkout (đơn 2). Kiểm chứng: `GET /api/orders/<đơn 2>` | Đơn 2 chỉ chứa SP B, `total_amount` = giá B. | TC-FR08-18 chỉ kiểm `GET /api/cart` trả `[]`, chưa thử chu trình `Empty → Non-Empty → Empty` lần thứ hai. |
| **EXT-FR08-07** | State | Giỏ có dòng nhưng số lượng bằng 0 | User đã login | Setup: `POST /api/cart` với `quantity: 0`. Test: `POST /api/checkout` | HTTP `400` (coi như giỏ trống); không tạo đơn `0₫`. | AI chia giỏ thành `Empty` / `Non-Empty`, bỏ qua trạng thái "có dòng nhưng không có giá trị". |

---

# PHẦN 3: FR-17 — Quản lý Mã Giảm Giá (`GET /api/coupons`, `POST /api/admin/coupons`, `DELETE /api/admin/coupons/:id`)

| ID | Loại | Tên kịch bản | Điều kiện tiên quyết | Request / Các bước | Kết quả mong đợi | Vì sao AI bỏ sót |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **EXT-FR17-01** | Security (SEC-02/03) | JWT `alg: none` kèm `role: admin` | Có token user thường | `POST /api/admin/coupons` với token `alg: none`, payload `role: "admin"`, chữ ký trống. Kiểm chứng: admin `GET /api/coupons` | HTTP `401`/`403`; coupon không được tạo. | TC-FR17-33 chỉ sửa payload mà vẫn giữ chữ ký cũ, chưa thử bỏ thuật toán ký. |
| **EXT-FR17-02** | Security (SEC-06) | Mass assignment khi tạo coupon | Admin đã login; seed `SAVE10` có `id = 1` | Body hợp lệ `code: "MASS01"` kèm `"id":1,"is_active":0,"used_count":-100`. Kiểm chứng: `GET /api/coupons` | Các trường không được phép bị bỏ qua; `SAVE10` (`id = 1`) không bị ghi đè hay tắt; `MASS01` có `id` mới. | AI chỉ áp mass assignment cho FR-01/FR-08, không nghĩ tới API admin vì cho rằng admin là người tin cậy. |
| **EXT-FR17-03** | Security (SEC-03) | User thường xóa coupon vừa tạo (không phải dữ liệu seed) | Admin vừa tạo `RBAC01` (`id = Y`); có token user thường | `DELETE /api/admin/coupons/Y` với token user. Kiểm chứng: admin `GET /api/coupons` | HTTP `403`; `RBAC01` vẫn còn. | TC-FR17-32 chỉ thử với id seed `1`; cần thử với coupon mới để loại trừ trường hợp server chỉ bảo vệ dữ liệu seed. |
| **EXT-FR17-04** | State | Tạo trùng `code` đồng thời (race condition) | Admin đã login; `RACE01` chưa tồn tại | Gửi **song song** 2 request `POST /api/admin/coupons` cùng `code: "RACE01"` | Đúng 1 request `200`/`201`; `GET /api/coupons` chỉ có 1 dòng `RACE01`. | TC-FR17-22 chỉ gửi tuần tự, nên không biết DB có ràng buộc `UNIQUE` hay chỉ kiểm ở tầng ứng dụng. |
| **EXT-FR17-05** | State | Lần tạo lỗi không chiếm mất `code` | Admin đã login; `RETRY01` chưa tồn tại | Bước 1: `code: "RETRY01"`, `discount_value: 0`. Bước 2: `RETRY01` với dữ liệu hợp lệ | Bước 1: `400`. Bước 2: `200`/`201`. | AI đã có mẫu này ở FR-01 (TC-FR01-25) nhưng không áp lại cho FR-17. |
| **EXT-FR17-06** | State | Xóa một mã không ảnh hưởng mã khác | Admin tạo `ISO-A` (`id = A`) và `ISO-B` (`id = B`) | Bước 1: `DELETE /api/admin/coupons/A`. Bước 2: `GET /api/coupons` | `ISO-A` biến mất; `ISO-B` còn nguyên đủ trường; số lượng mã seed không đổi. | TC-FR17-24 chỉ kiểm mã bị xóa đã biến mất, không kiểm tác động phụ (ví dụ `WHERE` sai làm xóa nhiều dòng). |
| **EXT-FR17-07** | State (Assumption) | Tạo coupon đã hết hạn ngay khi tạo | Admin đã login | `POST /api/admin/coupons` với `expired_at: "2020-01-01"`. Kiểm chứng: `GET /api/coupons` | Đặc tả không quy định → gắn nhãn **Assumption**: hoặc `400`, hoặc tạo được nhưng ở trạng thái hết hạn. Ghi nhận như **Spec Gap**. | Sơ đồ trạng thái của AI chỉ có `Not Exists → Active → Deleted`, thiếu trạng thái `Expired`. |

---

## Phân tích: Vì sao AI bỏ sót các test case trên

1. **Do prompt:** Mỗi lần chỉ đưa một endpoint, nên AI chỉ xét phân vùng của body hiện tại. Rủi ro đến từ dữ liệu đã chuẩn bị trước (giỏ hàng) bị bỏ qua — EXT-FR08-01, 02, 07.
2. **Do giới hạn của model:** AI hiểu "chuyển đổi trạng thái" là một chuỗi request chạy tuần tự, nên bỏ qua race condition (EXT-FR01-04, EXT-FR08-05, EXT-FR17-04). AI cũng không đem mẫu test tốt từ API này áp sang API khác (EXT-FR17-05) và chỉ liệt kê các tấn công JWT/mass assignment phổ biến nhất.
3. **Do đặc điểm API:** Đặc tả cho client gửi `price` và `quantity` vào giỏ, và không định nghĩa trạng thái hết hạn của coupon. AI coi đó là đúng thay vì coi là rủi ro.

> [!NOTE]
> Các ca race condition (EXT-FR01-04, EXT-FR08-05, EXT-FR17-04) không chạy được bằng Collection Runner tuần tự; cần chạy 2 tiến trình Newman song song hoặc dùng script (ví dụ `Promise.all` trong Node.js).
