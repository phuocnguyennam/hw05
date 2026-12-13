# Báo Cáo Kiểm Thử Tự Động — HW04 Automation Testing (HW04-AI)
- **Họ và tên:** Nguyễn Nam Phước
- **Mã số sinh viên:** 23120073
- **Môn học:** Kiểm thử Phần mềm (Software Testing)
- **Hệ thống kiểm thử (SUT):** EShop — `https://github.com/ttbhanh/eshop-sut`
  - Backend API: `http://localhost:3000`
  - Frontend Web: `http://localhost:5173`
  - Web Admin: `http://localhost:5174`
- **Repository công khai (Public GitHub):** `https://github.com/phuocnguyennam/hw05` (thư mục `HW04_23120073/`)
- **Video Demo (Unlisted YouTube):** https://youtu.be/7SmcOi3BVX0
---

## 1. Lựa chọn Tính năng & Phạm vi Đặc tả
| Pool | Mã tính năng | Tên tính năng | Phân hệ | Số TC tự động |
| :---: | :---: | :--- | :--- | :---: |
| **Pool A** | **FR-02** | Đăng nhập & Khóa tài khoản | Frontend Web (`:5173`) | **14** |
| **Pool B** | **FR-08** | Thanh toán (Checkout) | Frontend Web (`:5173`) | **13** |
| **Pool C** | **FR-14** | Quản lý Danh mục (Category CRUD) | Web Admin (`:5174`) | **13** |
| **Tổng** | **3 features** | — | — | **40 TC** |
---

## 2. Danh sách 40 Test Case

### 2.1 FR-02 — Đăng nhập & Khóa tài khoản (`tests/fr02-login.spec.ts` — 14 TC)

| ID | Kịch bản / Phân vùng | Loại | Kết quả mong đợi | Căn cứ README | Kết quả (3 browsers) |
|---|---|---|---|---|---|
| `TC-FR02-01` | Email đã đăng ký (V) + mật khẩu đúng (V) | Positive | `200`, chuyển `/`, lưu JWT | FR-02 d.43 | **PASS** (3/3) |
| `TC-FR02-02` | Email đã đăng ký + mật khẩu sai (I) | Negative | `401`, báo lỗi, không có token | FR-02 d.41–42 | **PASS** (3/3) |
| `TC-FR02-03` | Mật khẩu chỉ khác chữ hoa/thường (I) | Negative | `401`, bị từ chối | FR-02 | **PASS** (3/3) |
| `TC-FR02-04` | Email chưa đăng ký (I) | Negative | `401`, bị từ chối | FR-02 | **PASS** (3/3) |
| `TC-FR02-05` | Email sai định dạng, thiếu `@` (I) | Negative | HTML5 chặn, không gửi `/login` | FR-02 d.44 | **FAIL** (BUG-03) |
| `TC-FR02-06` | Sai 2 lần → đúng (biên dưới ngưỡng 3) | Edge | `200`, chưa bị khóa | FR-02 d.42 | **FAIL** (BUG-01) |
| `TC-FR02-07` | Sai 3 lần liên tiếp → nhập đúng ngay | Edge | `403`, tài khoản bị khóa | FR-02 d.42 | **PASS** (3/3) |
| `TC-FR02-08` | Đang khóa (< 30 giây, chờ 15s) + đúng | Edge | `403`, vẫn bị từ chối | FR-02 d.42 | **PASS** (3/3) |
| `TC-FR02-09` | Hết khóa (≥ 30 giây, chờ 32s) + đúng | Edge | `200`, đăng nhập thành công | FR-02 d.42 | **FAIL** (BUG-02) |
| `TC-FR02-10` | Sai 2 → đúng → sai 1 → đúng (không liên tiếp) | Edge | `200`, không bị khóa | FR-02 d.42 | **FAIL** (BUG-01) |
| `TC-FR02-11` | Request cần xác thực sau đăng nhập | Positive | Có header `Authorization: Bearer` | FR-02 d.43 | **PASS** (3/3) |
| `TC-FR02-12` | Thuộc tính ô Email | GUI | `type="email"` | FR-02 d.44, FR-22 | **FAIL** (BUG-03) |
| `TC-FR02-13` | Thuộc tính ô Mật khẩu | GUI | `type="password"` | FR-22 d.254 | **FAIL** (BUG-03) |
| `TC-FR02-14` | Vị trí thông báo lỗi đăng nhập | GUI | Nằm **trên** nút submit | FR-22 d.255 | **FAIL** (BUG-04) |

### 2.2 FR-08 — Thanh toán / Checkout (`tests/fr08-checkout.spec.ts` — 13 TC)

| ID | Kịch bản / Phân vùng | Loại | Kết quả mong đợi | Căn cứ README | Kết quả (3 browsers) |
|---|---|---|---|---|---|
| `TC-FR08-01` | Đã đăng nhập (V), giỏ có 1 sản phẩm | Positive | `200`, hiển thị thanh toán thành công | FR-08 | **PASS** (3/3) |
| `TC-FR08-02` | Chưa đăng nhập (I) vào `/checkout` | Negative | `401`, không thể thanh toán | FR-08 d.104 | **PASS** (3/3) |
| `TC-FR08-03` | Token không hợp lệ trong localStorage (I) | Negative | `401`/`403`, không thể thanh toán | FR-08 d.104, SEC-02 | **PASS** (3/3) |
| `TC-FR08-04` | Tổng tiền 1 sản phẩm × SL 1 | Positive | Bằng đúng đơn giá | FR-08 d.105 | **PASS** (3/3) |
| `TC-FR08-05` | Tổng tiền nhiều sản phẩm, SL > 1 | Positive | Bằng `Σ(đơn giá × số lượng)` | FR-08 d.105 | **PASS** (3/3) |
| `TC-FR08-06` | Ô tổng tiền thanh toán | Negative | Không cho sửa trực tiếp | FR-08 d.105 | **FAIL** (BUG-05) |
| `TC-FR08-07` | Danh sách sản phẩm trên `/checkout` | Positive | Khớp đầy đủ với giỏ hàng | FR-08 d.106 | **PASS** (3/3) |
| `TC-FR08-08` | Client sửa `total_amount = 1` (route intercept) | Security | Backend lưu đúng tổng tiền thật | FR-08 d.107 | **FAIL** (BUG-06) |
| `TC-FR08-09` | Trạng thái giỏ hàng sau khi thanh toán | Positive | Giỏ hàng trống | FR-08 d.108 | **FAIL** (BUG-07) |
| `TC-FR08-10` | Breadcrumb trên trang `/checkout` | GUI | Có hiển thị Breadcrumb | FR-23 d.263 | **FAIL** (BUG-08) |
| `TC-FR08-11` | Định dạng tiền tệ trên `/checkout` | GUI | Có dấu phân cách hàng nghìn + `₫` | FR-21 d.246 | **PASS** (3/3) |
| `TC-FR08-12` | Số thẻ `<h1>` trên trang `/checkout` | GUI | Đúng 1 thẻ `<h1>` | FR-21 d.247 | **FAIL** (BUG-09) |
| `TC-FR08-13` | Màu nút "Xác Nhận Thanh Toán" | GUI | Màu xanh dương | FR-21 d.245 | **FAIL** (BUG-10) |

### 2.3 FR-14 — Quản lý Danh mục (`tests/fr14-category.spec.ts` — 13 TC)

| ID | Kịch bản / Phân vùng | Loại | Kết quả mong đợi | Căn cứ README | Kết quả (3 browsers) |
|---|---|---|---|---|---|
| `TC-FR14-01` | Admin thêm danh mục tên hợp lệ (V) | Positive | `200`, xuất hiện trong bảng | FR-14 | **PASS** (3/3) |
| `TC-FR14-02` | Thêm danh mục tên rỗng `""` (I) | Negative | Bị từ chối, bảng không đổi | FR-14 d.189 | **FAIL** (BUG-11) |
| `TC-FR14-03` | Thêm danh mục chỉ khoảng trắng (I – diễn giải) | Negative | Bị từ chối, bảng không đổi | FR-14 d.189 | **FAIL** (BUG-11) |
| `TC-FR14-04` | Thêm danh mục tên tiếng Việt có dấu (V) | Positive | Lưu và hiển thị đúng dấu | FR-14, FR-21 | **PASS** (3/3) |
| `TC-FR14-05` | Xem danh sách danh mục | Positive | Số dòng bảng = `GET /api/categories` | FR-14 | **PASS** (3/3) |
| `TC-FR14-06` | Tải lại trang sau khi thêm danh mục | Positive | Danh mục vẫn còn trong bảng | FR-14 | **PASS** (3/3) |
| `TC-FR14-07` | Xóa danh mục vừa tạo | Positive | Biến mất khỏi bảng và API | FR-14 | **PASS** (3/3) |
| `TC-FR14-08` | Tên chứa payload HTML/XSS (SEC-04) | Security | Hiển thị dạng chữ, không chạy script | SEC-04 d.281 | **PASS** (3/3) |
| `TC-FR14-09` | Tên chứa ký tự SQL `' OR 1=1 --` (SEC-05) | Security | Lưu và hiển thị nguyên văn | SEC-05 d.282 | **PASS** (3/3) |
| `TC-FR14-10` | `POST /api/categories` bằng token `user` (I) | Security | Bị từ chối `401`/`403` | FR-12, SEC-03 | **FAIL** (BUG-12) |
| `TC-FR14-11` | `DELETE /api/categories/:id` bằng token `user` (I) | Security | Bị từ chối `401`/`403` | FR-12, SEC-03 | **FAIL** (BUG-12) |
| `TC-FR14-12` | Nhãn ô tên danh mục (trường bắt buộc) | GUI | Có `<label>` kèm ký hiệu `*` | FR-22 d.252 | **FAIL** (BUG-13) |
| `TC-FR14-13` | Màu nút Xóa danh mục | GUI | Màu đỏ | FR-21 d.245 | **PASS** (3/3) |

---

## 3. Kết quả Thực thi Đa Trình Duyệt (9 Browser Runs)

Toàn bộ 9 lượt chạy được thực thi thực tế trên máy sinh viên bằng Playwright `1.66.0` (Chrome, Edge, Firefox), mỗi lượt tạo 1 thư mục HTML report độc lập hiển thị `Run by: 23120073` kèm dấu thời gian ISO 8601 trong tiêu đề và metadata:

| # | Feature | Trình duyệt | Tổng TC | Pass | Fail | Thời điểm chạy (ISO 8601) | Thư mục HTML Report |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| 1 | FR-02 | Chrome | 14 | 7 | 7 | `2026-12-12T12:27:01+07:00` | `reports/fr02_chrome_20261212_122701/` |
| 2 | FR-02 | Edge | 14 | 7 | 7 | `2026-12-12T12:28:43+07:00` | `reports/fr02_msedge_20261212_122843/` |
| 3 | FR-02 | Firefox | 14 | 7 | 7 | `2026-12-12T12:30:54+07:00` | `reports/fr02_firefox_20261212_123054/` |
| 4 | FR-08 | Chrome | 13 | 7 | 6 | `2026-12-12T12:59:29+07:00` | `reports/fr08_chrome_20261212_125929/` |
| 5 | FR-08 | Edge | 13 | 7 | 6 | `2026-12-12T13:00:36+07:00` | `reports/fr08_msedge_20261212_130036/` |
| 6 | FR-08 | Firefox | 13 | 7 | 6 | `2026-12-12T13:01:39+07:00` | `reports/fr08_firefox_20261212_130139/` |
| 7 | FR-14 | Chrome | 13 | 8 | 5 | `2026-12-12T12:51:55+07:00` | `reports/fr14_chrome_20261212_125155/` |
| 8 | FR-14 | Edge | 13 | 8 | 5 | `2026-12-12T12:56:34+07:00` | `reports/fr14_msedge_20261212_125634/` |
| 9 | FR-14 | Firefox | 13 | 8 | 5 | `2026-12-12T13:02:59+07:00` | `reports/fr14_firefox_20261212_130259/` |
| **Tổng** | **3 features** | **9 runs** | **120** | **66** | **54** | — | **9 báo cáo HTML độc lập** |

**Nhận xét đa trình duyệt:** Cả 3 trình duyệt (Chrome, Edge, Firefox) cho kết quả **nhất quán 100%** (66 pass / 54 fail trên tổng 120 lượt chạy test case; toàn bộ 54 lượt fail đều tương ứng với 13 bug thật của SUT — xem [bug_report.md](bug_report.md)).

---

## 4. Hành vi ngoài đặc tả & Test Case không tự động hóa

### 4.1 Hành vi `README.md` không mô tả (không tạo TC giả định)
- **FR-02:** nội dung chuỗi thông báo lỗi chính xác; ô trống có bắt buộc hay không; bộ đếm số lần sai có hiển thị trên UI hay không.
- **FR-08:** hành vi thanh toán khi giỏ trống; bắt buộc nhập địa chỉ giao hàng / số điện thoại trên UI; kiểm tra tồn kho; ô mã giảm giá trên trang Checkout (thuộc **FR-09**, ngoài phạm vi FR-08).
- **FR-14:** trùng tên danh mục; độ dài tối đa của tên; chức năng Sửa danh mục (README chỉ quy định Thêm / Xem / Xóa); hộp thoại xác nhận khi xóa; xóa danh mục đang có sản phẩm.

### 4.2 Test case không tự động hóa được
Tất cả 40 test case đã thiết kế đều **đã được tự động hóa 100%** và chạy end-to-end trên 3 trình duyệt. Riêng `TC-FR02-08` và `TC-FR02-09` phụ thuộc đồng hồ thời gian thực (15 giây và 32 giây) do backend SQLite tính `new Date() < new Date(user.locked_until)` phía server, nên không thể giả lập bằng `page.clock` phía client mà phải dùng chờ thời gian thực có chủ đích.

---

## 5. Human Review & Gap Analysis (Phân tích lỗi của AI)

| ID | Vị trí | AI làm sai / thiếu gì? | Nguyên nhân | Cách sinh viên sửa & Commit |
|---|---|---|---|---|
| **HR-01** | Thiết kế TC FR-14 | Đề xuất 2 TC kiểm tra quyền truy cập toàn phân hệ Web Admin (user thường / chưa đăng nhập) trong FR-14 | **Đặc điểm feature + mục tiêu prompt:** FR-14 chỉ có 2 dòng mô tả nên AI cố kéo yêu cầu từ FR-12 vào cho đủ ≥ 12 TC | Loại bỏ 2 TC thuộc FR-12 khỏi kế hoạch; FR-14 còn 13 TC đúng phạm vi |


---

## 6. Tổng hợp Bug & Agent Skill

- **Bug Report:** Chi tiết 13 bug độc lập (2 Critical, 5 High, 1 Medium, 5 Low) kèm bước tái hiện, nguyên nhân gốc, link GitHub Issues `#13`–`#25` và ảnh chụp minh chứng xem tại [bug_report.md](bug_report.md).
- **Agent Skill:** Quy trình tự động hóa tái sử dụng (Anti-Hallucination EP design → POM → Data-Driven JSON → 3-browser runner → Gap Analysis → AI Audit) được đóng gói tại [skill/eshop-playwright-automation/SKILL.md](skill/eshop-playwright-automation/SKILL.md).
