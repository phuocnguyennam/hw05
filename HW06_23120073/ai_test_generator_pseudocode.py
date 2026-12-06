"""
AI-Driven API Test Generator — Python Pseudocode (HW06 — Bloom-AI G9.5)
Student ID: 23120073
Matches self-drawn architecture diagram: Screenshots/AItest_generator.png
"""

from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from typing import Dict, List, Literal

AuditLabel = Literal["VALID", "INCOMPLETE", "INVALID"]


@dataclass
class APISpecContext:
    api_id: str
    endpoints: List[Dict]            # [{"method": "POST", "path": "/api/register", "headers": [...]}]
    param_domains: Dict[str, Dict]   # {"email": {"valid": [...], "invalid": [...], "bva": [...]}}
    state_machine: Dict              # {"states": [...], "transitions": [...]}
    security_rules: List[str]        # ["SEC-01", "SEC-02", ..., "SEC-07"]
    response_schemas: Dict           # Expected HTTP status & JSON contract
    spec_gaps: List[str] = field(default_factory=list)


@dataclass
class TestCase:
    tc_id: str
    category: Literal["EP_BVA", "STATE", "SECURITY", "SCHEMA"]
    name: str
    preconditions: str
    request: Dict
    expected_result: str
    source: Literal["AI-Generated", "AI-Fixed", "Human-Extension"] = "AI-Generated"
    audit_label: AuditLabel = "VALID"
    audit_note: str = ""


# ==============================================================================
# BLOCK 2: Trích xuất endpoint, method, header, phân tích miền giá trị
# ==============================================================================
def extract_and_analyze_spec(api_spec_md: str, readme_srs_md: str, api_id: str) -> APISpecContext:
    """Parse api_specification.md + README.md for a selected API and flag Spec Gaps."""
    endpoints = llm_extract_endpoints(api_spec_md, api_id)
    param_domains = llm_analyze_domains(api_spec_md, readme_srs_md, api_id)
    state_machine = llm_extract_state_machine(readme_srs_md, api_id)
    security_rules = extract_applicable_sec_rules(readme_srs_md, api_id)
    response_schemas, spec_gaps = extract_schemas_and_gaps(api_spec_md, api_id)

    return APISpecContext(
        api_id=api_id,
        endpoints=endpoints,
        param_domains=param_domains,
        state_machine=state_machine,
        security_rules=security_rules,
        response_schemas=response_schemas,
        spec_gaps=spec_gaps,
    )


# ==============================================================================
# BLOCK 3: Tạo 4 subagent tạo test case (song song)
# ==============================================================================
def subagent_equivalence_partition(ctx: APISpecContext) -> List[TestCase]:
    """Subagent 1 — Phân vùng tương đương & BVA (1 invalid partition per TC)."""
    return llm_generate_cases(
        role="ISTQB Equivalence Partitioning & BVA Specialist",
        context=ctx,
        constraints=[
            "Cover every valid and invalid partition + boundaries for all parameters.",
            "Strict ISTQB rule: isolate exactly ONE invalid partition per test case (no fault masking).",
            "Do NOT invent undocumented constraints; mark any assumptions explicitly.",
        ],
    )


def subagent_state_transition(ctx: APISpecContext) -> List[TestCase]:
    """Subagent 2 — State transition (valid lifecycle, invalid transitions, rollback)."""
    return llm_generate_cases(
        role="State Transition Testing Specialist",
        context=ctx,
        constraints=[
            "Cover valid transitions, invalid transitions, replay/double-submit, and rollback on error.",
            "Include explicit post-condition verification requests (e.g., GET /api/cart, GET /api/orders/:id).",
        ],
    )


def subagent_security(ctx: APISpecContext) -> List[TestCase]:
    """Subagent 3 — Security (SEC-01..SEC-07, SQLi, XSS, RBAC, IDOR, Mass Assignment)."""
    return llm_generate_cases(
        role="API Security Testing Specialist",
        context=ctx,
        constraints=[
            "Map every test case to SEC-01..SEC-07 or business-logic risks (e.g., Price Tampering).",
            "Ensure SQLi payloads bypass format validators to actually reach DB queries.",
            "Scope XSS assertions to API layer (Content-Type JSON, no 500) and defer DOM render to GUI test.",
        ],
    )


def subagent_schema_validation(ctx: APISpecContext) -> List[TestCase]:
    """Subagent 4 — Schema validation (status codes, Content-Type, JSON contract)."""
    return llm_generate_cases(
        role="API Contract & Schema Specialist",
        context=ctx,
        constraints=[
            "Validate exact HTTP status, Content-Type: application/json, required keys, and data types.",
            "Verify no sensitive fields (password, stack trace, SQL errors) leak in responses.",
            "Tag undocumented response contracts as [Spec Gap] instead of guessing.",
        ],
    )


def spawn_four_subagents(ctx: APISpecContext) -> List[TestCase]:
    """Run all 4 specialized subagents concurrently and merge their outputs."""
    with ThreadPoolExecutor(max_workers=4) as pool:
        f_ep = pool.submit(subagent_equivalence_partition, ctx)
        f_st = pool.submit(subagent_state_transition, ctx)
        f_sec = pool.submit(subagent_security, ctx)
        f_sch = pool.submit(subagent_schema_validation, ctx)

        merged = f_ep.result() + f_st.result() + f_sec.result() + f_sch.result()
    return deduplicate_test_cases(merged)


# ==============================================================================
# BLOCK 4: Human Review <-> Gán nhãn và sửa lỗi (Iterative Loop)
# ==============================================================================
def human_review_and_fix_loop(
    draft_tcs: List[TestCase], ctx: APISpecContext
) -> List[TestCase]:
    """Human labels VALID/INCOMPLETE/INVALID; AI refines until 100% VALID."""
    current_tcs = draft_tcs

    while True:
        # Step 4a: Human Review — assign VALID / INCOMPLETE / INVALID + ISTQB notes
        reviewed_tcs = human_audit_and_label(current_tcs, ctx.spec_gaps)
        defective = [tc for tc in reviewed_tcs if tc.audit_label in ("INVALID", "INCOMPLETE")]

        if not defective:
            break

        # Step 4b: Gán nhãn và sửa lỗi — split merged partitions, fix oracles, add verify steps
        current_tcs = refine_and_fix_cases(reviewed_tcs, defective, ctx)

    # Add human-designed extensions for edge cases the AI missed
    human_extensions = human_add_extension_cases(reviewed_tcs, ctx)
    return reviewed_tcs + human_extensions


# ==============================================================================
# BLOCK 5 & 6: Thực thi test case -> Báo cáo
# ==============================================================================
def run_ai_test_generator_pipeline(
    api_spec_path: str,
    readme_path: str,
    selected_apis: List[str],
    student_id: str = "23120073",
    base_url: str = "http://localhost:3000",
    min_tc_per_api: int = 35,
):
    # BLOCK 1: Input (api_specification + README + danh sách API được chọn)
    api_spec_md = read_file(api_spec_path)
    readme_srs_md = read_file(readme_path)

    final_suite: Dict[str, List[TestCase]] = {}

    for api_id in selected_apis:
        # BLOCK 2: Trích xuất endpoint, method, header, phân tích miền giá trị
        ctx = extract_and_analyze_spec(api_spec_md, readme_srs_md, api_id)

        # BLOCK 3: Tạo 4 subagent tạo test case
        draft_tcs = spawn_four_subagents(ctx)

        # BLOCK 4: Human Review <-> Gán nhãn và sửa lỗi
        approved_tcs = human_review_and_fix_loop(draft_tcs, ctx)
        assert len(approved_tcs) >= min_tc_per_api, f"{api_id} below target {min_tc_per_api} TCs"
        final_suite[api_id] = approved_tcs

    # BLOCK 5: Thực thi test case (Postman Collection + Newman)
    collection_json = export_postman_collection(
        final_suite,
        pre_request_headers={"X-Student-Id": student_id},
    )
    env_json = export_postman_environment(base_url=base_url, student_id=student_id)
    newman_result = execute_newman(
        collection_json,
        env_json,
        reporters=["cli", "htmlextra", "json"],
    )

    # BLOCK 6: Báo cáo (HTML Report, Excel, Markdown, Root-Cause Bug Report)
    export_excel_summary(final_suite, newman_result.json_summary)
    update_markdown_report(final_suite, newman_result.json_summary)
    bugs = group_failures_by_root_cause(newman_result.failed_assertions)
    export_bug_report(bugs)

    return {
        "final_suite": final_suite,
        "newman_html": newman_result.html_path,
        "bugs": bugs,
    }
