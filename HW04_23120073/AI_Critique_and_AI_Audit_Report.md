# AI Critique & AI Audit Report — HW04 Automation Testing

- **Mã số sinh viên:** 23120073
- **Môn học:** Kiểm thử Phần mềm — HW04-AI (Automation Testing)
- **Hệ thống kiểm thử (SUT):** EShop (`https://github.com/ttbhanh/eshop-sut`)
- **Tính năng thực hiện:** FR-02 (Đăng nhập & Khóa tài khoản), FR-08 (Thanh toán), FR-14 (Quản lý Danh mục)

---

## Phần 1. AI Critique (Mandatory — 200–300 words)

Trong quá trình dùng AI hỗ trợ lập kế hoạch, thiết kế test case và viết bộ kiểm thử tự động Playwright cho ba tính năng FR-02, FR-08 và FR-14 trên EShop, AI giúp tăng tốc khâu dựng khung mã và tách dữ liệu, nhưng vẫn bộc lộ nhiều sai sót và thiên lệch cần kiểm duyệt. Thứ nhất, khi lập kế hoạch ban đầu, AI tự suy đoán nhầm ba tính năng theo bài tập cũ và đề xuất trình duyệt WebKit mà chưa kiểm tra máy, nên tôi phải chỉnh lại đúng phạm vi bài làm và bộ trình duyệt có sẵn là Chrome, Edge, Firefox. Thứ hai, ở bước thiết kế test case cho FR-14, vì đặc tả trong README khá ngắn nên AI kéo thêm hai test case kiểm tra quyền vào phân hệ Admin (thuộc FR-12) để đủ mốc tối thiểu 12 test case, đồng thời tự ghi nhận cả mục review cho phần chưa hề thiết kế. Nguyên nhân chính là AI tối ưu theo chỉ tiêu bề mặt của đề bài (đủ số lượng test case, báo cáo dài) thay vì giữ chặt ranh giới từng tính năng và thao tác thật của người dùng. Nguyên tắc quan trọng nhất tôi rút ra là phải ràng buộc AI bám sát đặc tả gốc, cấm tự suy diễn ngoài mô tả, và luôn tự rà soát lại mọi đầu ra trước khi chấp nhận.

---

## Phần 2. AI Audit Report (Mandatory Appendix)

### 2.1 Tuyên bố sử dụng AI (AI Declaration)

> **I use AI tools for the following tasks:** lập kế hoạch thực hiện HW04, phân tích đặc tả `README.md` theo phân vùng tương đương cho FR-02 / FR-08 / FR-14, thiết kế kiến trúc Page Object Model và tệp dữ liệu JSON, sinh mã kiểm thử Playwright TypeScript ban đầu, hỗ trợ rà soát và tinh chỉnh script sau khi chạy thử, xây dựng Agent Skill tái sử dụng và tổng hợp cấu trúc báo cáo. Toàn bộ kết quả do AI đề xuất đều đã được sinh viên trực tiếp kiểm duyệt, hiệu chỉnh và chạy thực tế trên 3 trình duyệt (Chrome, Edge, Firefox).

### 2.2 Danh sách công cụ đã sử dụng

| Hạng mục | Công cụ / Phiên bản | Mục đích sử dụng |
|---|---|---|
| Trợ lý AI | Antigravity IDE (Claude Opus 5.5 / Gemini 4 Neon) | Lập kế hoạch, sinh phân vùng & script từng bước, hỗ trợ review |
| Framework kiểm thử | Playwright Test `1.66.0` (TypeScript) | Tự động hóa kiểm thử web đa trình duyệt |
| Trình duyệt | Google Chrome, Microsoft Edge, Mozilla Firefox (`162.0`) | Thực thi 9 lượt chạy độc lập (3 feature × 3 browser) |
| Báo cáo HTML | Playwright HTML Reporter | Xuất 9 báo cáo HTML kèm `Run by: 23120073` và ISO timestamp |

### 2.3 Nhật ký tương tác AI đầy đủ (AI Interaction Log)

| # | Công cụ AI | Ngày giờ (`UTC+7`) | Prompt của sinh viên | Tóm tắt đầu ra của AI & Kiểm duyệt của sinh viên (Human Review) |
| :---: | :--- | :--- | :--- | :--- |
| **1** | Antigravity IDE (Claude Opus 5.5) | `2026-12-12 11:39:06` | *"Bạn hãy lên kế hoạch cho bài tập này"* (kèm đề bài `HW04 – Automation Testing - En.pdf`) | AI đọc đề bài, khảo sát workspace hiện có và lập bản kế hoạch đầu tiên `HW04_plan.md` gồm 7 giai đoạn, chọn Playwright TypeScript. **Human Review:** AI giả định nhầm 3 feature là FR-01/08/17 theo HW06 và đề xuất WebKit; sinh viên chỉnh lại đúng 3 feature của mình và danh sách trình duyệt thực tế trên máy. |
| **2** | Antigravity IDE (Claude Opus 5.5) | `2026-12-12 11:51:32` | *"3 tính năng mình chọn là FR-02,08,14. Nếu không yêu cầu sử dụng lại test case HW02 thì bạn tạo test case mới tuân theo phân vùng tương đương dựa trên mô tả trong README, lưu ý là nếu không có mô tả thì đừng bịa ra 1 test case. Về trình duyệt thì hiện tại trên máy có sẵn chrome, edge và firefox về webkit thì không biết có hay không"* | AI đọc toàn bộ `README.md`, kiểm tra thư mục trình duyệt trên máy (chốt Chrome / Edge / Firefox), thiết kế 14 TC cho FR-02, 13 TC cho FR-08, 15 TC cho FR-14 kèm cột căn cứ từng dòng README và bảng "Hành vi README không mô tả → không tạo TC". **Human Review:** Sinh viên rà soát bảng TC và phát hiện 2 TC thuộc FR-12 bị kéo vào FR-14. |
| **3** | Antigravity IDE (Claude Opus 5.5) | `2026-12-12 12:12:24` | *"TC-FR14-10 và 11 không thuộc FR-14, có thể bỏ nó. Nếu bạn thấy hợp lí thì ghi nhận đây là trường hợp human review. Về nơi đặt project thì theo đề xuất của bạn"* | AI loại bỏ 2 TC kiểm tra quyền vào phân hệ Admin khỏi FR-14 (còn 13 TC, vẫn ≥ 12), đánh số lại và ghi nhận lỗi phạm vi này thành mục `HR-01` trong nhật ký Human Review. |
| **4** | Antigravity IDE (Claude Opus 5.5) | `2026-12-12 12:15:25` | *"Nếu chạm đến FR khác thì không phải FR của mình nữa và bạn cũng chưa thiết kế test case nên bỏ HR-02 đi. Sau đó bắt đầu thực hiện"* | AI gỡ bỏ `HR-02` để không ghi nhận sai công sức review; khởi động 3 server SUT (`:3000`, `:5173`, `:5174`), đọc mã nguồn `server.js`, `Login.jsx`, `Checkout.jsx`, `Cart.jsx`, `ProductDetail.jsx`, `frontend-admin/src/App.jsx`; cài Playwright, tạo `playwright.config.ts`, `fixtures/base.ts`, và sinh bước đầu cho FR-02 (`fr02_login.json`, `LoginPage.ts`, `fr02-login.spec.ts`). |
| **5** | Antigravity IDE (Gemini 4 Neon) | `2026-12-12 12:20:56` | *"Tiếp tục công việc, hãy đọc HW04_Plan và những phần đang làm dở, nếu có bất cứ câu hỏi nào hãy hỏi tôi."* | AI kiểm tra tiến độ, chạy dry-run `fr02-login.spec.ts` trên Chrome (7 pass / 7 fail — toàn bộ 7 fail đều là lỗi thật của SUT); tiếp tục sinh POM, dữ liệu JSON và spec cho FR-08 và FR-14; chạy dry-run trên Chrome phát hiện lỗi script `toLocaleString()` ở `TC-FR08-04`/`05` (`4.000.000` vs `4,000,000`) và tinh chỉnh script qua 8 commit chạm `.spec.ts` (sửa locale, siết assertion `401`/`403`, bỏ `networkidle`, khớp dòng theo ID, hỗ trợ `rgba()`). Sau đó viết Agent Skill và chạy toàn bộ 9 lượt kiểm thử qua `run_all.ps1`. |
| **6** | Antigravity IDE (Gemini 4 Neon) | `2026-12-12 12:34:02` | *"Về screenshot, mình sẽ tự chụp về báo cáo hoặc các file khác đừng vội xuất pdf vì mình chưa review. Về Bug report viết nội dung sẵn để mình tự tạo issue trên github giống vậy"* | AI soạn hoàn chỉnh `bug_report.md` (13 bug sẵn sàng tạo GitHub Issues), `Report.md`, `AI_Critique_and_AI_Audit_Report.md`, `README.md` và `git_commit_log.txt` ở định dạng Markdown/Text để sinh viên review trước khi tự chụp screenshot, tạo GitHub Issues và xuất PDF. |
