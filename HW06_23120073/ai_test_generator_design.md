# Thiết Kế AI-Driven API Test Generator — Diagram & Pseudocode (HW06 — Mục 7, Bloom-AI G9.5)

- **Sinh viên:** 23120073
- **Mục tiêu:** Thiết kế hệ thống tự động sinh bộ kiểm thử API từ đặc tả của EShop SUT (`api_specification.md` & `README.md`) theo kiến trúc **Multi-Subagent + Human-in-the-Loop Review**.

---

## 1. Sơ Đồ Kiến Trúc (Self-Drawn Diagram)

![AI Test Generator Architecture](./Screenshots/AItest_generator.png)

### Giải thích các khối thiết kế chính
1. **Input (`api_specification + README + danh sách API được chọn`):** Nạp đặc tả API, yêu cầu nghiệp vụ (FR-01–FR-24), yêu cầu bảo mật (SEC-01–SEC-07) và danh sách 3 API thuộc 3 Pool (`FR-01`, `FR-08`, `FR-17`).
2. **Trích xuất & Phân tích (`Trích xuất endpoint, method, header, phân tích miền giá trị`):** Phân tách từng endpoint thành cấu trúc chuẩn hóa (URL, HTTP method, headers bắt buộc, schema request/response, miền giá trị hợp lệ/không hợp lệ, sơ đồ trạng thái) và gắn cờ các **Spec Gaps**.
3. **Tạo 4 Subagent song song (`Tạo 4 subagent tạo test case`):** Thay vì dùng một prompt chung gây loãng ngữ cảnh, bộ điều phối khởi chạy đồng thời 4 subagent chuyên biệt:
   - **Subagent 1 — Phân vùng tương đương:** Áp dụng ISTQB EP & BVA, đảm bảo mỗi phân vùng không hợp lệ nằm trên một test case riêng biệt để tránh che lỗi (fault masking).
   - **Subagent 2 — State transition:** Sinh các chuỗi chuyển đổi trạng thái hợp lệ, không hợp lệ (ví dụ checkout giỏ trống, double delete, double submit) và bước kiểm chứng trạng thái sau thao tác.
   - **Subagent 3 — Security:** Áp dụng SEC-01–SEC-07 (plaintext password, JWT thiếu/hết hạn/giả mạo, RBAC leo thang quyền, SQLi giữ định dạng hợp lệ, XSS tầng API, IDOR, Mass Assignment, Price Tampering).
   - **Subagent 4 — Schema validation:** Kiểm tra chính xác HTTP Status Code, `Content-Type: application/json`, khóa/kiểu dữ liệu JSON và không rò rỉ stack trace / trường nhạy cảm.
4. **Vòng lặp kiểm duyệt (`Human Review` ⇄ `Gán nhãn và sửa lỗi`):** Hợp nhất test case từ 4 subagent; con người kiểm duyệt, gán nhãn `VALID / INCOMPLETE / INVALID`, tách các ca gộp, loại bỏ ràng buộc tự bịa, bổ sung các ca mở rộng mà AI bỏ sót (Human Extension) và lặp lại đến khi 100% `VALID` (mục tiêu ≥ 35 TC/API).
5. **Thực thi (`Thực thi test case`):** Biên dịch bộ test case đã duyệt sang Postman Collection v2.1 + Environment (tự động gắn header `X-Student-Id` qua Pre-request Script), chạy tuần tự bằng Newman trên SUT (`http://localhost:3000`).
6. **Báo cáo (`Báo cáo`):** Tổng hợp kết quả Pass/Fail, xuất báo cáo Newman HTML, file Excel tổng hợp, cập nhật `report.md` và gom nhóm các ca fail theo nguyên nhân gốc (Root Cause Analysis) để lập Bug Report / GitHub Issues.

---

## 2. Pseudocode Chi Tiết

*(Xem thêm phiên bản Python pseudocode tại [ai_test_generator_pseudocode.py](./ai_test_generator_pseudocode.py))*

```text
ALGORITHM AI_Driven_API_Test_Generator
INPUT:
    api_spec_file       : Path   // api_specification.md
    srs_readme_file     : Path   // README.md (FR-01..24, SEC-01..07)
    selected_apis       : List   // ["FR-01", "FR-08", "FR-17"]
    student_id          : String // "23120073"
    sut_base_url        : String // "http://localhost:3000"
    min_tc_per_api      : Int    // 35

OUTPUT:
    final_test_suite, newman_html_report, excel_summary, markdown_report, bug_report

BEGIN
    // BƯỚC 1: Nạp đầu vào
    api_spec_text <- READ_FILE(api_spec_file)
    srs_text      <- READ_FILE(srs_readme_file)
    all_final_tcs <- EMPTY_MAP()

    FOR EACH api_id IN selected_apis DO
        // BƯỚC 2: Trích xuất endpoint, method, header, phân tích miền giá trị
        context <- PARSE_AND_ANALYZE_SPEC(api_spec_text, srs_text, api_id)
        // context gồm: endpoints[], methods[], required_headers[],
        //              param_domains{}, state_machine, security_rules[], spec_gaps[]

        // BƯỚC 3: Tạo 4 Subagent tạo test case song song
        IN PARALLEL:
            ep_tcs       <- SUBAGENT_EQUIVALENCE_PARTITION(context)
            state_tcs    <- SUBAGENT_STATE_TRANSITION(context)
            security_tcs <- SUBAGENT_SECURITY(context)
            schema_tcs   <- SUBAGENT_SCHEMA_VALIDATION(context)
        END PARALLEL

        draft_tcs <- MERGE_AND_DEDUPLICATE(ep_tcs, state_tcs, security_tcs, schema_tcs)

        // BƯỚC 4: Vòng lặp Human Review <-> Gán nhãn và sửa lỗi
        REPEAT
            reviewed_tcs <- HUMAN_REVIEW(draft_tcs, context.spec_gaps)
            // Mỗi TC được gán nhãn: VALID | INCOMPLETE | INVALID + lý do ISTQB EP

            issues <- FILTER(reviewed_tcs, tc -> tc.label IN ["INVALID", "INCOMPLETE"])
            IF NOT IS_EMPTY(issues) THEN
                // Gán nhãn và sửa lỗi: tách ca gộp, sửa oracle mơ hồ, thêm bước verify
                draft_tcs <- REFINE_AND_FIX_TEST_CASES(reviewed_tcs, issues, context)
            END IF
        UNTIL ALL(tc.label == "VALID" FOR tc IN reviewed_tcs)

        // Bổ sung các ca mở rộng AI bỏ sót (Security & State Transition)
        human_ext_tcs <- HUMAN_EXTEND_MISSED_CASES(reviewed_tcs, context)
        final_api_tcs <- CONCAT(reviewed_tcs, human_ext_tcs)

        ASSERT LENGTH(final_api_tcs) >= min_tc_per_api
        all_final_tcs[api_id] <- final_api_tcs
    END FOR

    // BƯỚC 5: Thực thi test case (Postman + Newman)
    postman_collection <- BUILD_POSTMAN_COLLECTION(
        all_final_tcs,
        pre_request_header = {"X-Student-Id": student_id}
    )
    postman_env        <- BUILD_POSTMAN_ENVIRONMENT(sut_base_url, student_id)
    execution_result   <- RUN_NEWMAN(postman_collection, postman_env, reporters=["cli", "htmlextra", "json"])

    // BƯỚC 6: Xuất Báo cáo
    newman_html_report <- execution_result.html_report
    excel_summary      <- EXPORT_EXCEL_WORKBOOK(all_final_tcs, execution_result.json_summary)
    markdown_report    <- UPDATE_MARKDOWN_REPORT(all_final_tcs, execution_result.json_summary)
    root_cause_bugs    <- GROUP_FAILURES_BY_ROOT_CAUSE(execution_result.failed_cases)
    bug_report         <- GENERATE_BUG_REPORT(root_cause_bugs)

    RETURN (all_final_tcs, newman_html_report, excel_summary, markdown_report, bug_report)
END
```
