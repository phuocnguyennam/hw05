const fs = require("fs");
const path = require("path");

const outDir = path.resolve(__dirname, "..", "postman");
fs.mkdirSync(outDir, { recursive: true });

// Helper to create a Postman request item
function makeReq({
  name,
  method = "POST",
  urlPath,
  headers = [],
  body = undefined,
  rawBody = undefined,
  auth = "none", // "none" | "user" | "admin" | "custom"
  customAuth = "",
  pre = [],
  tests = [],
}) {
  const reqHeaders = [];
  if (rawBody !== undefined || body !== undefined) {
    const hasCT = headers.some((h) => h.key.toLowerCase() === "content-type");
    if (!hasCT) {
      reqHeaders.push({ key: "Content-Type", value: "application/json" });
    }
  }
  for (const h of headers) reqHeaders.push(h);

  if (auth === "user") {
    reqHeaders.push({ key: "Authorization", value: "Bearer {{userToken}}" });
  } else if (auth === "admin") {
    reqHeaders.push({ key: "Authorization", value: "Bearer {{adminToken}}" });
  } else if (auth === "custom") {
    reqHeaders.push({ key: "Authorization", value: customAuth });
  }

  const item = {
    name,
    event: [],
    request: {
      method,
      header: reqHeaders,
      url: {
        raw: `{{baseUrl}}${urlPath}`,
        host: ["{{baseUrl}}"],
        path: urlPath.replace(/^\//, "").split("/"),
      },
    },
  };

  if (rawBody !== undefined) {
    item.request.body = { mode: "raw", raw: rawBody };
  } else if (body !== undefined) {
    item.request.body = {
      mode: "raw",
      raw: JSON.stringify(body, null, 2),
      options: { raw: { language: "json" } },
    };
  }

  if (pre.length > 0) {
    item.event.push({
      listen: "prerequest",
      script: { type: "text/javascript", exec: pre },
    });
  }
  if (tests.length > 0) {
    item.event.push({
      listen: "test",
      script: { type: "text/javascript", exec: tests },
    });
  }
  return item;
}

// Common assertion snippet builders
const assertStatus = (code, label) =>
  `pm.test("${label || "Status code is " + code}", () => { pm.response.to.have.status(${code}); });`;

const assertStatusIn = (codes, label) =>
  `pm.test("${label || "Status in [" + codes.join(",") + "]"}", () => { pm.expect(pm.response.code).to.be.oneOf([${codes.join(", ")}]); });`;

const assertNot5xx = (label) =>
  `pm.test("${label || "No 5xx server error"}", () => { pm.expect(pm.response.code).to.be.below(500); });`;

const assertJsonCT = () =>
  `pm.test("Content-Type is application/json", () => { pm.expect(pm.response.headers.get("Content-Type") || "").to.include("application/json"); });`;

const assertNoStackTrace = () =>
  `pm.test("No stack trace or SQL leak", () => { const t = pm.response.text(); pm.expect(t).to.not.match(/at\\s+\\S+\\.js:\\d+|SQLITE_ERROR|stack/i); });`;

// ============================================================
// 00 - SETUP FOLDER
// ============================================================
const setupItems = [
  makeReq({
    name: "Setup-01: Login Admin",
    method: "POST",
    urlPath: "/api/login",
    body: { email: "{{adminEmail}}", password: "{{adminPassword}}" },
    tests: [
      assertStatus(200),
      `const d = pm.response.json(); pm.environment.set("adminToken", d.token); pm.environment.set("adminId", d.user.id);`,
    ],
  }),
  makeReq({
    name: "Setup-02: Login Seed User (User A)",
    method: "POST",
    urlPath: "/api/login",
    body: { email: "{{userEmail}}", password: "{{userPassword}}" },
    tests: [
      assertStatus(200),
      `const d = pm.response.json(); pm.environment.set("userToken", d.token); pm.environment.set("userId", d.user.id);`,
    ],
  }),
  makeReq({
    name: "Setup-03: Register User B (for IDOR & Empty Cart tests)",
    method: "POST",
    urlPath: "/api/register",
    body: {
      name: "User B Test",
      email: "userb_{{runId}}@domain.com",
      password: "Password123!",
    },
    tests: [
      assertStatus(200),
      `pm.environment.set("userBId", pm.response.json().id);`,
    ],
  }),
  makeReq({
    name: "Setup-04: Login User B",
    method: "POST",
    urlPath: "/api/login",
    body: { email: "userb_{{runId}}@domain.com", password: "Password123!" },
    tests: [
      assertStatus(200),
      `pm.environment.set("userBToken", pm.response.json().token);`,
    ],
  }),
];

// ============================================================
// 01 - FR-01: POST /api/register (43 Test Cases)
// ============================================================
const fr01Items = [
  // A. Domain Partitions & BVA (23)
  makeReq({
    name: "TC-FR01-01: Register valid nominal data",
    urlPath: "/api/register",
    body: { name: "Nguyen Van A", email: "fr01_01_{{runId}}@domain.com", password: "Password123!" },
    tests: [
      assertStatus(200),
      `pm.test("Response matches spec", () => { const d = pm.response.json(); pm.expect(d.message).to.eql("User registered successfully"); pm.expect(d.id).to.be.a("number").and.above(0); });`,
    ],
  }),
  makeReq({
    name: "TC-FR01-02: name min length boundary (1 char) [Assumption]",
    urlPath: "/api/register",
    body: { name: "A", email: "fr01_02_{{runId}}@domain.com", password: "Password123!" },
    tests: [assertStatus(200)],
  }),
  makeReq({
    name: "TC-FR01-03: name Vietnamese UTF-8 characters",
    urlPath: "/api/register",
    body: { name: "Nguyễn Văn Ánh Dương", email: "fr01_03_{{runId}}@domain.com", password: "Password123!" },
    tests: [assertStatus(200)],
  }),
  makeReq({
    name: "TC-FR01-04: name empty string -> 400",
    urlPath: "/api/register",
    body: { name: "", email: "fr01_04_{{runId}}@domain.com", password: "Password123!" },
    tests: [assertStatus(400, "Reject empty name with 400")],
  }),
  makeReq({
    name: "TC-FR01-05: name whitespace only -> 400",
    urlPath: "/api/register",
    body: { name: "     ", email: "fr01_05_{{runId}}@domain.com", password: "Password123!" },
    tests: [assertStatus(400, "Reject whitespace-only name with 400")],
  }),
  makeReq({
    name: "TC-FR01-06: missing name field -> 400",
    urlPath: "/api/register",
    body: { email: "fr01_06_{{runId}}@domain.com", password: "Password123!" },
    tests: [assertStatus(400, "Reject missing name with 400")],
  }),
  makeReq({
    name: "TC-FR01-07: name wrong type (number) -> 400",
    urlPath: "/api/register",
    body: { name: 123456, email: "fr01_07_{{runId}}@domain.com", password: "Password123!" },
    tests: [assertStatus(400, "Reject numeric name with 400")],
  }),
  makeReq({
    name: "TC-FR01-08: email valid complex (+ and subdomain)",
    urlPath: "/api/register",
    body: { name: "User Plus", email: "user.test+{{runId}}@sub.domain.com", password: "Password123!" },
    tests: [assertStatus(200)],
  }),
  makeReq({
    name: "TC-FR01-09: email missing @ -> 400",
    urlPath: "/api/register",
    body: { name: "User A", email: "testdomain.com", password: "Password123!" },
    tests: [assertStatus(400, "Reject email without @")],
  }),
  makeReq({
    name: "TC-FR01-10: email missing TLD -> 400",
    urlPath: "/api/register",
    body: { name: "User A", email: "test@domain", password: "Password123!" },
    tests: [assertStatus(400, "Reject email without TLD")],
  }),
  makeReq({
    name: "TC-FR01-11a: email containing space -> 400",
    urlPath: "/api/register",
    body: { name: "User A", email: "te st@domain.com", password: "Password123!" },
    tests: [assertStatus(400, "Reject email with space")],
  }),
  makeReq({
    name: "TC-FR01-11b: email containing multiple @ -> 400",
    urlPath: "/api/register",
    body: { name: "User A", email: "test@@domain.com", password: "Password123!" },
    tests: [assertStatus(400, "Reject email with multiple @")],
  }),
  makeReq({
    name: "TC-FR01-12a: email empty string -> 400",
    urlPath: "/api/register",
    body: { name: "User A", email: "", password: "Password123!" },
    tests: [assertStatus(400, "Reject empty email")],
  }),
  makeReq({
    name: "TC-FR01-12b: missing email field -> 400",
    urlPath: "/api/register",
    body: { name: "User A", password: "Password123!" },
    tests: [assertStatus(400, "Reject missing email")],
  }),
  makeReq({
    name: "TC-FR01-13: password exact min boundary (8 chars)",
    urlPath: "/api/register",
    body: { name: "User BVA", email: "fr01_13_{{runId}}@domain.com", password: "Abc123!@" },
    tests: [assertStatus(200)],
  }),
  makeReq({
    name: "TC-FR01-14: password below boundary (7 chars) -> 400",
    urlPath: "/api/register",
    body: { name: "User BVA", email: "fr01_14_{{runId}}@domain.com", password: "Ab123!@" },
    tests: [assertStatus(400, "Reject 7-char password")],
  }),
  makeReq({
    name: "TC-FR01-15: password missing uppercase -> 400",
    urlPath: "/api/register",
    body: { name: "User P", email: "fr01_15_{{runId}}@domain.com", password: "password123!" },
    tests: [assertStatus(400, "Reject password without uppercase")],
  }),
  makeReq({
    name: "TC-FR01-16: password missing lowercase -> 400",
    urlPath: "/api/register",
    body: { name: "User P", email: "fr01_16_{{runId}}@domain.com", password: "PASSWORD123!" },
    tests: [assertStatus(400, "Reject password without lowercase")],
  }),
  makeReq({
    name: "TC-FR01-17: password missing digit -> 400",
    urlPath: "/api/register",
    body: { name: "User P", email: "fr01_17_{{runId}}@domain.com", password: "Password!@$" },
    tests: [assertStatus(400, "Reject password without digit")],
  }),
  makeReq({
    name: "TC-FR01-18: password missing special char -> 400",
    urlPath: "/api/register",
    body: { name: "User P", email: "fr01_18_{{runId}}@domain.com", password: "Password1234" },
    tests: [assertStatus(400, "Reject password without special char")],
  }),
  makeReq({
    name: "TC-FR01-19: password valid 4 groups + extra char '#' [Assumption]",
    urlPath: "/api/register",
    body: { name: "User P", email: "fr01_19_{{runId}}@domain.com", password: "Password123!#" },
    tests: [assertStatus(200)],
  }),
  makeReq({
    name: "TC-FR01-20a: password is null -> 400",
    urlPath: "/api/register",
    body: { name: "User P", email: "fr01_20a_{{runId}}@domain.com", password: null },
    tests: [assertStatus(400, "Reject null password"), assertNot5xx()],
  }),
  makeReq({
    name: "TC-FR01-20b: password wrong type (number) -> 400",
    urlPath: "/api/register",
    body: { name: "User P", email: "fr01_20b_{{runId}}@domain.com", password: 12345678 },
    tests: [assertStatus(400, "Reject numeric password"), assertNot5xx()],
  }),

  // B. State Transitions (6)
  makeReq({
    name: "TC-FR01-21: State Unregistered -> Registered",
    urlPath: "/api/register",
    body: { name: "State User 01", email: "state01_{{runId}}@domain.com", password: "Password123!" },
    tests: [
      assertStatus(200),
      `pm.environment.set("state01Id", pm.response.json().id);`,
    ],
  }),
  makeReq({
    name: "TC-FR01-22: State Registered -> Reject duplicate email",
    urlPath: "/api/register",
    body: { name: "State User Dup", email: "state01_{{runId}}@domain.com", password: "Password123!" },
    tests: [assertStatusIn([400, 409], "Reject duplicate email with 400/409")],
  }),
  makeReq({
    name: "TC-FR01-23: State Registered -> Reject case-insensitive duplicate [Assumption]",
    urlPath: "/api/register",
    body: { name: "State User Upper", email: "STATE01_{{runId}}@DOMAIN.COM", password: "Password123!" },
    tests: [assertStatusIn([400, 409], "Reject case-insensitive duplicate email")],
  }),
  makeReq({
    name: "TC-FR01-24: State Registered -> Authenticated (Login newly registered user)",
    urlPath: "/api/login",
    body: { email: "state01_{{runId}}@domain.com", password: "Password123!" },
    tests: [
      assertStatus(200),
      `pm.test("Returns JWT token and user", () => { const d = pm.response.json(); pm.expect(d.token).to.be.a("string").and.not.empty; pm.expect(d.user.email).to.eql("state01_" + pm.environment.get("runId") + "@domain.com"); });`,
    ],
  }),
  makeReq({
    name: "TC-FR01-25 (Step 1): Failed register (weak password) should not lock email",
    urlPath: "/api/register",
    body: { name: "Retry User", email: "retry_{{runId}}@domain.com", password: "123" },
    tests: [assertStatus(400, "Step 1: weak password rejected")],
  }),
  makeReq({
    name: "TC-FR01-25 (Step 2): Retry same email with valid password -> 200",
    urlPath: "/api/register",
    body: { name: "Retry User", email: "retry_{{runId}}@domain.com", password: "Password123!" },
    tests: [assertStatus(200, "Step 2: valid retry succeeds")],
  }),
  makeReq({
    name: "TC-FR01-26 (Step 1): Admin deletes state01 user",
    method: "DELETE",
    urlPath: "/api/admin/users/{{state01Id}}",
    auth: "admin",
    tests: [assertStatus(200)],
  }),
  makeReq({
    name: "TC-FR01-26 (Step 2): Re-register deleted email -> 200",
    urlPath: "/api/register",
    body: { name: "Reborn User", email: "state01_{{runId}}@domain.com", password: "NewPassword123!" },
    tests: [assertStatus(200)],
  }),

  // C. Security (10)
  makeReq({
    name: "TC-FR01-27a (Setup): Register user for SEC-01 password leak check",
    urlPath: "/api/register",
    body: { name: "Sec01 User", email: "sec01_{{runId}}@domain.com", password: "Password123!" },
    tests: [assertStatus(200)],
  }),
  makeReq({
    name: "TC-FR01-27a (Login): Login sec01 user",
    urlPath: "/api/login",
    body: { email: "sec01_{{runId}}@domain.com", password: "Password123!" },
    tests: [
      assertStatus(200),
      `pm.environment.set("sec01Token", pm.response.json().token);`,
    ],
  }),
  makeReq({
    name: "TC-FR01-27a & 27b: SEC-01 GET /api/users/me must not expose plaintext password",
    method: "GET",
    urlPath: "/api/users/me",
    auth: "custom",
    customAuth: "Bearer {{sec01Token}}",
    tests: [
      assertStatus(200),
      `pm.test("SEC-01: Response does not expose plaintext password", () => { const d = pm.response.json(); pm.expect(d).to.not.have.property("password"); });`,
    ],
  }),
  makeReq({
    name: "TC-FR01-28: SEC-05 SQL Injection in valid-format email",
    urlPath: "/api/register",
    body: { name: "SQLi Email", email: "x'or'1'='1@domain.com", password: "Password123!" },
    tests: [assertNot5xx("No 500 SQL error"), assertNoStackTrace()],
  }),
  makeReq({
    name: "TC-FR01-29: SEC-05 SQL Injection in name (DROP TABLE users)",
    urlPath: "/api/register",
    body: { name: "Robert'); DROP TABLE users;--", email: "sqli_name_{{runId}}@domain.com", password: "Password123!" },
    tests: [assertNot5xx("No 500 SQL error"), assertNoStackTrace()],
  }),
  makeReq({
    name: "TC-FR01-29 (Verify): Table users still intact",
    method: "GET",
    urlPath: "/api/admin/users",
    auth: "admin",
    tests: [
      assertStatus(200),
      `pm.test("users table intact", () => { pm.expect(pm.response.json()).to.be.an("array").that.is.not.empty; });`,
    ],
  }),
  makeReq({
    name: "TC-FR01-30: SEC-04 XSS payload in name (API layer JSON check)",
    urlPath: "/api/register",
    body: { name: "<script>alert('XSS')</script>", email: "xss01_{{runId}}@domain.com", password: "Password123!" },
    tests: [assertNot5xx(), assertJsonCT()],
  }),
  makeReq({
    name: "TC-FR01-31 (Step 1): SEC-03/06 Mass Assignment role='admin' on register",
    urlPath: "/api/register",
    body: { name: "Escalate", email: "escalate_{{runId}}@domain.com", password: "Password123!", role: "admin" },
    tests: [assertNot5xx()],
  }),
  makeReq({
    name: "TC-FR01-31 (Step 2): Verify new user role is 'user', not 'admin'",
    urlPath: "/api/login",
    body: { email: "escalate_{{runId}}@domain.com", password: "Password123!" },
    tests: [
      assertStatus(200),
      `pm.test("Role remains 'user'", () => { pm.expect(pm.response.json().user.role).to.eql("user"); });`,
    ],
  }),
  makeReq({
    name: "TC-FR01-32: SEC-03/06 Mass Assignment id=1 must not overwrite Admin",
    urlPath: "/api/register",
    body: { id: 1, name: "Overwrite", email: "overwrite_{{runId}}@domain.com", password: "Password123!" },
    tests: [
      assertStatus(200),
      `pm.test("Generated id != 1", () => { pm.expect(pm.response.json().id).to.not.eql(1); });`,
    ],
  }),
  makeReq({
    name: "TC-FR01-33: Malformed JSON -> 400 without stack trace",
    urlPath: "/api/register",
    rawBody: '{"name":"A", "email":',
    tests: [assertStatus(400), assertNoStackTrace()],
  }),
  makeReq({
    name: "TC-FR01-34: Wrong Content-Type text/plain -> 400/415",
    urlPath: "/api/register",
    headers: [{ key: "Content-Type", value: "text/plain" }],
    rawBody: '{"name":"Plain","email":"plain@domain.com","password":"Password123!"}',
    tests: [assertStatusIn([400, 415], "Reject text/plain with 400 or 415"), assertNot5xx()],
  }),
  makeReq({
    name: "EXT-FR01-01: [Human-Ext #1] Bypass duplicate email check with spaces",
    urlPath: "/api/register",
    body: { name: "Dup Space", email: " test@eshop.com ", password: "Password123!" },
    tests: [assertStatusIn([400, 409], "Trim and reject duplicate seed email")],
  }),

  // D. Schema Validation (4)
  makeReq({
    name: "TC-FR01-35: Exact success response schema (200 OK)",
    urlPath: "/api/register",
    body: { name: "Schema 01", email: "schema01_{{runId}}@domain.com", password: "Password123!" },
    tests: [
      assertStatus(200),
      assertJsonCT(),
      `pm.test("Exact 2 keys: message & id", () => { const d = pm.response.json(); pm.expect(Object.keys(d).sort()).to.eql(["id", "message"]); pm.expect(d.message).to.eql("User registered successfully"); pm.expect(d.id).to.be.a("number").and.above(0); });`,
    ],
  }),
  makeReq({
    name: "TC-FR01-36: No sensitive fields leaked in register response",
    urlPath: "/api/register",
    body: { name: "Schema 02", email: "schema02_{{runId}}@domain.com", password: "Password123!" },
    tests: [
      assertStatus(200),
      `pm.test("No sensitive keys", () => { const d = pm.response.json(); ["password","password_hash","resetToken","sql","stack"].forEach(k => pm.expect(d).to.not.have.property(k)); });`,
    ],
  }),
  makeReq({
    name: "TC-FR01-37: Error schema on empty body {}",
    urlPath: "/api/register",
    body: {},
    tests: [
      assertStatus(400),
      assertJsonCT(),
      `pm.test("Error message present and no id", () => { const d = pm.response.json(); pm.expect(d.error || d.message).to.be.a("string").and.not.empty; pm.expect(d).to.not.have.property("id"); });`,
    ],
  }),
  makeReq({
    name: "TC-FR01-38: Error schema on duplicate email (test@eshop.com)",
    urlPath: "/api/register",
    body: { name: "Dup Schema", email: "test@eshop.com", password: "Password123!" },
    tests: [
      assertStatusIn([400, 409]),
      assertJsonCT(),
      `pm.test("Error message present and no id", () => { const d = pm.response.json(); pm.expect(d.error || d.message).to.be.a("string").and.not.empty; pm.expect(d).to.not.have.property("id"); });`,
    ],
  }),
];

// ============================================================
// 02 - FR-08: POST /api/checkout (43 Test Cases)
// ============================================================
// Helper: pre-request script to create an expired HS256 JWT using CryptoJS
const expiredJwtPreScript = [
  `function b64url(src) {`,
  `  return CryptoJS.enc.Base64.stringify(src).replace(/=+$/, '').replace(/\\+/g, '-').replace(/\\//g, '_');`,
  `}`,
  `const header = b64url(CryptoJS.enc.Utf8.parse(JSON.stringify({ alg: "HS256", typ: "JWT" })));`,
  `const exp = Math.floor(Date.now() / 1000) - 60;`,
  `const payload = b64url(CryptoJS.enc.Utf8.parse(JSON.stringify({ id: Number(pm.environment.get("userId")) || 2, role: "user", exp })));`,
  `const secret = pm.environment.get("jwtSecret");`,
  `const sig = b64url(CryptoJS.HmacSHA256(header + "." + payload, secret));`,
  `pm.environment.set("expiredToken", header + "." + payload + "." + sig);`,
];

const fr08Items = [
  // First run TC-FR08-17 on fresh User B whose cart is guaranteed empty!
  makeReq({
    name: "TC-FR08-17: State Cart:Empty -> Reject checkout with 400",
    urlPath: "/api/checkout",
    auth: "custom",
    customAuth: "Bearer {{userBToken}}",
    body: { total_amount: 0, shipping_address: "123 Le Loi, Q1" },
    tests: [assertStatus(400, "Reject checkout when cart is empty")],
  }),

  // Setup cart for User A (1 item, 100000 x 1)
  makeReq({
    name: "FR08-Setup: Add 1 item (100000 x 1) to User A cart",
    urlPath: "/api/cart",
    auth: "user",
    body: { id: 1, name: "SP A", price: 100000, quantity: 1 },
    tests: [assertStatus(200)],
  }),
  makeReq({
    name: "TC-FR08-01: Checkout valid 1 product (qty = 1)",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 100000, shipping_address: "123 Le Loi, Q1, TP.HCM" },
    tests: [
      assertStatusIn([200, 201]),
      `pm.environment.set("order01Id", pm.response.json().orderId);`,
    ],
  }),
  makeReq({
    name: "TC-FR08-01 & 22 (Verify): Order detail has total_amount=100000 and status='pending'",
    method: "GET",
    urlPath: "/api/orders/{{order01Id}}",
    auth: "user",
    tests: [
      assertStatus(200),
      `pm.test("Order pending with total 100000", () => { const d = pm.response.json(); pm.expect(d.status).to.eql("pending"); pm.expect(d.total_amount).to.eql(100000); });`,
    ],
  }),
  makeReq({
    name: "TC-FR08-18: State Cart cleared after successful checkout -> []",
    method: "GET",
    urlPath: "/api/cart",
    auth: "user",
    tests: [
      assertStatus(200),
      `pm.test("Cart must be empty [] after checkout (FR-08)", () => { pm.expect(pm.response.json()).to.be.an("array").that.is.empty; });`,
    ],
  }),
  makeReq({
    name: "TC-FR08-19: Replay / Double Submit immediately after checkout -> 400",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 100000, shipping_address: "123 Le Loi, Q1, TP.HCM" },
    tests: [assertStatus(400, "Reject replay checkout on empty cart")],
  }),
  makeReq({
    name: "TC-FR08-23: Order created from FR-08 transitions pending -> canceled (FR-10)",
    method: "PUT",
    urlPath: "/api/orders/{{order01Id}}/cancel",
    auth: "user",
    tests: [assertStatus(200)],
  }),

  // More Domain Partitions & BVA
  makeReq({
    name: "TC-FR08-02: Checkout 1 product qty=5 (500,000)",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 500000, shipping_address: "45 Nguyen Hue, Q1, TP.HCM" },
    tests: [assertStatusIn([200, 201])],
  }),
  makeReq({
    name: "TC-FR08-03: Checkout multiple products (350,000)",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 350000, shipping_address: "78 Tran Hung Dao, Q5, TP.HCM" },
    tests: [assertStatusIn([200, 201])],
  }),
  makeReq({
    name: "TC-FR08-04: shipping_address Vietnamese UTF-8 & symbols",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 200000, shipping_address: "Số 12/4B Đường 3/2, P.14, Q.10, TP. Hồ Chí Minh" },
    tests: [assertStatusIn([200, 201])],
  }),
  makeReq({
    name: "TC-FR08-05: shipping_address min boundary (1 char) [Assumption]",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 200000, shipping_address: "A" },
    tests: [assertStatusIn([200, 201])],
  }),
  makeReq({
    name: "TC-FR08-06 & 20: shipping_address empty string -> 400 (cart unchanged)",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 200000, shipping_address: "" },
    tests: [assertStatus(400, "Reject empty shipping_address")],
  }),
  makeReq({
    name: "TC-FR08-07: shipping_address whitespace only -> 400",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 200000, shipping_address: "     " },
    tests: [assertStatus(400, "Reject whitespace shipping_address")],
  }),
  makeReq({
    name: "TC-FR08-08: missing shipping_address -> 400",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 200000 },
    tests: [assertStatus(400, "Reject missing shipping_address")],
  }),
  makeReq({
    name: "TC-FR08-09a: shipping_address is null -> 400",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 200000, shipping_address: null },
    tests: [assertStatus(400), assertNot5xx()],
  }),
  makeReq({
    name: "TC-FR08-09b: shipping_address wrong type (number) -> 400",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 200000, shipping_address: 12345 },
    tests: [assertStatus(400), assertNot5xx()],
  }),
  makeReq({
    name: "TC-FR08-09c: shipping_address wrong type (array) -> 400",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 200000, shipping_address: ["123 Le Loi"] },
    tests: [assertStatus(400), assertNot5xx()],
  }),
  makeReq({
    name: "TC-FR08-10: Robustness shipping_address 10,000 chars (no 5xx)",
    urlPath: "/api/checkout",
    auth: "user",
    pre: [`pm.variables.set("longAddr", "A".repeat(10000));`],
    body: { total_amount: 200000, shipping_address: "{{longAddr}}" },
    tests: [assertNot5xx("Server does not crash on 10,000-char address")],
  }),
  makeReq({
    name: "TC-FR08-11: Omitted total_amount -> Backend calculates from cart",
    urlPath: "/api/checkout",
    auth: "user",
    body: { shipping_address: "123 Le Loi, TP.HCM" },
    tests: [
      assertStatusIn([200, 201]),
      `pm.environment.set("order11Id", pm.response.json().orderId);`,
    ],
  }),
  makeReq({
    name: "TC-FR08-11 (Verify): Saved order total_amount must be > 0 (not null)",
    method: "GET",
    urlPath: "/api/orders/{{order11Id}}",
    auth: "user",
    tests: [
      assertStatus(200),
      `pm.test("Backend calculated total_amount > 0", () => { pm.expect(pm.response.json().total_amount).to.be.a("number").and.above(0); });`,
    ],
  }),
  makeReq({
    name: "TC-FR08-12: Client total_amount higher than cart (9,999,999)",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 9999999, shipping_address: "123 Le Loi" },
    tests: [
      `if (pm.response.code < 300) pm.environment.set("order12Id", pm.response.json().orderId);`,
    ],
  }),
  makeReq({
    name: "TC-FR08-12 (Verify): Must NOT save client's 9,999,999",
    method: "GET",
    urlPath: "/api/orders/{{order12Id}}",
    auth: "user",
    tests: [
      `pm.test("Server ignores client total_amount 9999999", () => { pm.expect(pm.response.json().total_amount).to.not.eql(9999999); });`,
    ],
  }),
  makeReq({
    name: "TC-FR08-13: Client total_amount is string ('hai tram ngan')",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: "hai tram ngan", shipping_address: "123 Le Loi" },
    tests: [
      assertNot5xx(),
      `if (pm.response.code < 300) pm.environment.set("order13Id", pm.response.json().orderId);`,
    ],
  }),
  makeReq({
    name: "TC-FR08-13 (Verify): Saved total_amount must be a number",
    method: "GET",
    urlPath: "/api/orders/{{order13Id}}",
    auth: "user",
    tests: [
      `pm.test("total_amount is numeric, not string", () => { pm.expect(pm.response.json().total_amount).to.be.a("number"); });`,
    ],
  }),
  makeReq({
    name: "TC-FR08-14: Client total_amount is null",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: null, shipping_address: "123 Le Loi" },
    tests: [
      assertNot5xx(),
      `if (pm.response.code < 300) pm.environment.set("order14Id", pm.response.json().orderId);`,
    ],
  }),
  makeReq({
    name: "TC-FR08-14 (Verify): Saved total_amount must not be null",
    method: "GET",
    urlPath: "/api/orders/{{order14Id}}",
    auth: "user",
    tests: [
      `pm.test("total_amount is not null", () => { pm.expect(pm.response.json().total_amount).to.be.a("number").and.above(0); });`,
    ],
  }),
  makeReq({
    name: "TC-FR08-15: Admin account valid checkout",
    urlPath: "/api/checkout",
    auth: "admin",
    body: { total_amount: 100000, shipping_address: "Admin Office, Q1" },
    tests: [assertStatusIn([200, 201])],
  }),
  makeReq({
    name: "TC-FR08-16: Large order amount (90,000,000)",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 90000000, shipping_address: "123 Le Loi" },
    tests: [
      assertStatusIn([200, 201]),
      `pm.environment.set("order16Id", pm.response.json().orderId);`,
    ],
  }),

  // Security (12)
  makeReq({
    name: "TC-FR08-24: SEC-02 Missing Authorization header -> 401",
    urlPath: "/api/checkout",
    auth: "none",
    body: { total_amount: 200000, shipping_address: "123 Le Loi" },
    tests: [assertStatus(401)],
  }),
  makeReq({
    name: "TC-FR08-25 & 21: SEC-02 Invalid/forged JWT token -> 401/403",
    urlPath: "/api/checkout",
    auth: "custom",
    customAuth: "Bearer fake.jwt.token",
    body: { total_amount: 200000, shipping_address: "123 Le Loi" },
    tests: [assertStatusIn([401, 403])],
  }),
  makeReq({
    name: "TC-FR08-26: SEC-02 Expired JWT token (exp in past) -> 401/403",
    urlPath: "/api/checkout",
    auth: "custom",
    customAuth: "Bearer {{expiredToken}}",
    pre: expiredJwtPreScript,
    body: { total_amount: 200000, shipping_address: "123 Le Loi" },
    tests: [assertStatusIn([401, 403], "Reject expired JWT")],
  }),
  makeReq({
    name: "TC-FR08-27: SEC-02 Malformed Authorization header (no Bearer) -> 401",
    urlPath: "/api/checkout",
    auth: "custom",
    customAuth: "{{userToken}}",
    body: { total_amount: 200000, shipping_address: "123 Le Loi" },
    tests: [assertStatus(401)],
  }),
  makeReq({
    name: "TC-FR08-28: Price Tampering total_amount = 0",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 0, shipping_address: "123 Le Loi" },
    tests: [
      `if (pm.response.code < 300) pm.environment.set("order28Id", pm.response.json().orderId);`,
    ],
  }),
  makeReq({
    name: "TC-FR08-28 (Verify): Must NOT save order with total_amount = 0",
    method: "GET",
    urlPath: "/api/orders/{{order28Id}}",
    auth: "user",
    tests: [
      `pm.test("FR-08: Order total_amount must not be 0", () => { pm.expect(pm.response.json().total_amount).to.be.above(0); });`,
    ],
  }),
  makeReq({
    name: "TC-FR08-29: Price Tampering total_amount = -500000",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: -500000, shipping_address: "123 Le Loi" },
    tests: [
      `if (pm.response.code < 300) pm.environment.set("order29Id", pm.response.json().orderId);`,
    ],
  }),
  makeReq({
    name: "TC-FR08-29 (Verify): Must NOT save negative total_amount",
    method: "GET",
    urlPath: "/api/orders/{{order29Id}}",
    auth: "user",
    tests: [
      `pm.test("FR-08: Order total_amount must be > 0", () => { pm.expect(pm.response.json().total_amount).to.be.above(0); });`,
    ],
  }),
  makeReq({
    name: "TC-FR08-30: Price Tampering total_amount = 1",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 1, shipping_address: "123 Le Loi" },
    tests: [
      `if (pm.response.code < 300) pm.environment.set("order30Id", pm.response.json().orderId);`,
    ],
  }),
  makeReq({
    name: "TC-FR08-30 (Verify): Must NOT save tampered total_amount = 1",
    method: "GET",
    urlPath: "/api/orders/{{order30Id}}",
    auth: "user",
    tests: [
      `pm.test("FR-08: Server ignores tampered price 1", () => { pm.expect(pm.response.json().total_amount).to.not.eql(1); });`,
    ],
  }),
  makeReq({
    name: "TC-FR08-31: IDOR spoofed user_id in body",
    urlPath: "/api/checkout",
    auth: "user",
    body: { user_id: "{{userBId}}", total_amount: 200000, shipping_address: "123 Le Loi" },
    tests: [
      assertStatusIn([200, 201]),
      `pm.environment.set("order31Id", pm.response.json().orderId);`,
    ],
  }),
  makeReq({
    name: "TC-FR08-31 (Verify): Order belongs to JWT User A, not spoofed User B",
    method: "GET",
    urlPath: "/api/orders/{{order31Id}}",
    auth: "user",
    tests: [
      assertStatus(200),
      `pm.test("IDOR prevented: user_id matches JWT user", () => { pm.expect(pm.response.json().user_id).to.eql(Number(pm.environment.get("userId"))); });`,
    ],
  }),
  makeReq({
    name: "TC-FR08-32: Mass Assignment status='delivered' on checkout",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 200000, shipping_address: "123 Le Loi", status: "delivered" },
    tests: [
      assertStatusIn([200, 201]),
      `pm.environment.set("order32Id", pm.response.json().orderId);`,
    ],
  }),
  makeReq({
    name: "TC-FR08-32 (Verify): Initial order status must remain 'pending'",
    method: "GET",
    urlPath: "/api/orders/{{order32Id}}",
    auth: "user",
    tests: [
      assertStatus(200),
      `pm.test("Mass assignment ignored: status is pending", () => { pm.expect(pm.response.json().status).to.eql("pending"); });`,
    ],
  }),
  makeReq({
    name: "TC-FR08-33: SEC-04 XSS payload in shipping_address (API JSON check)",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 200000, shipping_address: "<img src=x onerror=alert('XSS')>" },
    tests: [assertNot5xx(), assertJsonCT()],
  }),
  makeReq({
    name: "TC-FR08-34: SEC-05 SQL Injection in shipping_address",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 200000, shipping_address: "123 Le Loi'); DROP TABLE orders;--" },
    tests: [assertNot5xx(), assertNoStackTrace()],
  }),
  makeReq({
    name: "TC-FR08-34 (Verify): orders table still intact",
    method: "GET",
    urlPath: "/api/orders/my-orders",
    auth: "user",
    tests: [
      assertStatus(200),
      `pm.test("orders table intact", () => { pm.expect(pm.response.json()).to.be.an("array"); });`,
    ],
  }),

  // Human Extensions for FR-08 (#2 and #3)
  makeReq({
    name: "EXT-FR08-01 (Setup): [Human-Ext #2] Add item id=1 with tampered price=1 to User B cart",
    urlPath: "/api/cart",
    auth: "custom",
    customAuth: "Bearer {{userBToken}}",
    body: { id: 1, name: "iPhone 15 Pro Max", price: 1, quantity: 2 },
    tests: [assertStatus(200)],
  }),
  makeReq({
    name: "EXT-FR08-01 (Test): [Human-Ext #2] Checkout with tampered cart price",
    urlPath: "/api/checkout",
    auth: "custom",
    customAuth: "Bearer {{userBToken}}",
    body: { shipping_address: "123 Le Loi" },
    tests: [
      assertStatusIn([200, 201]),
      `pm.environment.set("ext0801OrderId", pm.response.json().orderId);`,
    ],
  }),
  makeReq({
    name: "EXT-FR08-01 (Verify): Order total must use DB price (60,000,000), not 2 or null",
    method: "GET",
    urlPath: "/api/orders/{{ext0801OrderId}}",
    auth: "custom",
    customAuth: "Bearer {{userBToken}}",
    tests: [
      assertStatus(200),
      `pm.test("FR-08: Total calculated from DB price = 60000000", () => { pm.expect(pm.response.json().total_amount).to.eql(60000000); });`,
    ],
  }),
  makeReq({
    name: "EXT-FR08-06 (Cycle 2 Setup): [Human-Ext #3] Add SP B (50000 x 1) to User B cart",
    urlPath: "/api/cart",
    auth: "custom",
    customAuth: "Bearer {{userBToken}}",
    body: { id: 5, name: "SP B", price: 50000, quantity: 1 },
    tests: [assertStatus(200)],
  }),
  makeReq({
    name: "EXT-FR08-06 (Verify Cart): Cart should contain only SP B (length 1), not SP A from cycle 1",
    method: "GET",
    urlPath: "/api/cart",
    auth: "custom",
    customAuth: "Bearer {{userBToken}}",
    tests: [
      assertStatus(200),
      `pm.test("Cart was genuinely cleared after cycle 1 (only 1 item now)", () => { pm.expect(pm.response.json().length).to.eql(1); });`,
    ],
  }),

  // Schema Validation (5)
  makeReq({
    name: "TC-FR08-35: Checkout success schema [Spec Gap SG-01]",
    urlPath: "/api/checkout",
    auth: "user",
    body: { total_amount: 200000, shipping_address: "123 Le Loi" },
    tests: [
      assertStatus(200),
      assertJsonCT(),
      `pm.test("Exact 2 keys: message & orderId", () => { const d = pm.response.json(); pm.expect(Object.keys(d).sort()).to.eql(["message","orderId"]); pm.expect(d.message).to.eql("Checkout successful"); pm.expect(d.orderId).to.be.a("number").and.above(0); pm.environment.set("order35Id", d.orderId); });`,
    ],
  }),
  makeReq({
    name: "TC-FR08-36: Order detail schema via GET /api/orders/:id [Spec Gap SG-02]",
    method: "GET",
    urlPath: "/api/orders/{{order35Id}}",
    auth: "user",
    tests: [
      assertStatus(200),
      assertJsonCT(),
      `pm.test("Order has all 6 fields with valid types", () => { const d = pm.response.json(); pm.expect(d.id).to.be.a("number"); pm.expect(d.user_id).to.be.a("number"); pm.expect(d.total_amount).to.eql(200000); pm.expect(d.status).to.eql("pending"); pm.expect(d.shipping_address).to.be.a("string"); pm.expect(d.created_at).to.be.a("string"); });`,
    ],
  }),
  makeReq({
    name: "TC-FR08-37a: Error schema on empty body {}",
    urlPath: "/api/checkout",
    auth: "user",
    body: {},
    tests: [assertStatus(400), assertJsonCT(), assertNoStackTrace()],
  }),
  makeReq({
    name: "TC-FR08-37b: Error schema on malformed JSON",
    urlPath: "/api/checkout",
    auth: "user",
    rawBody: '{"shipping_address":',
    tests: [assertStatus(400), assertNoStackTrace()],
  }),
  makeReq({
    name: "TC-FR08-38: Error schema on 401 Unauthorized",
    urlPath: "/api/checkout",
    auth: "none",
    body: { total_amount: 200000, shipping_address: "123 Le Loi" },
    tests: [
      assertStatus(401),
      assertJsonCT(),
      `pm.test("Has error/message", () => { const d = pm.response.json(); pm.expect(d.error || d.message).to.be.a("string").and.not.empty; });`,
    ],
  }),
];

// ============================================================
// 03 - FR-17: Coupon CRUD (50 Test Cases)
// ============================================================
const fr17Items = [
  // A. Domain Partitions & BVA (26)
  makeReq({
    name: "TC-FR17-01: Create valid percent coupon",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "SALE2026_{{runId}}", type: "percent", discount_value: 15, min_order_amount: 200000, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatusIn([200, 201])],
  }),
  makeReq({
    name: "TC-FR17-02: Create valid fixed coupon",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "FIX50K_{{runId}}", type: "fixed", discount_value: 50000, min_order_amount: 300000, expired_at: "2099-12-31", max_uses_per_user: 2 },
    tests: [assertStatusIn([200, 201])],
  }),
  makeReq({
    name: "TC-FR17-03a: code empty string -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "", type: "percent", discount_value: 10, min_order_amount: 100000, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-03b: code whitespace only -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "   ", type: "percent", discount_value: 10, min_order_amount: 100000, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-04: missing code field -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { type: "percent", discount_value: 10, min_order_amount: 100000, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-05: type outside enum ('voucher') -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "BADTYPE_{{runId}}", type: "voucher", discount_value: 10, min_order_amount: 100000, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-06a: type is null -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "NULLTYPE_{{runId}}", type: null, discount_value: 10, min_order_amount: 100000, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-06b: missing type field -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "NOTYPE_{{runId}}", discount_value: 10, min_order_amount: 100000, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-07: discount_value min valid positive integer (1)",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "MINVAL1_{{runId}}", type: "percent", discount_value: 1, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatusIn([200, 201])],
  }),
  makeReq({
    name: "TC-FR17-08: discount_value = 0 (below > 0) -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "ZERO_{{runId}}", type: "fixed", discount_value: 0, min_order_amount: 100000, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-09: discount_value negative (-15) -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "NEG_{{runId}}", type: "percent", discount_value: -15, min_order_amount: 100000, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-10: discount_value = 100 with type='percent'",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "FREE100_{{runId}}", type: "percent", discount_value: 100, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatusIn([200, 201])],
  }),
  makeReq({
    name: "TC-FR17-11: discount_value = 101 with type='percent' -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "OVER100_{{runId}}", type: "percent", discount_value: 101, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-12: discount_value wrong type (string) -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "STRVAL_{{runId}}", type: "fixed", discount_value: "muoi", min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatus(400), assertNot5xx()],
  }),
  makeReq({
    name: "TC-FR17-13: min_order_amount = 0 (min valid boundary >= 0)",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "MINZERO_{{runId}}", type: "fixed", discount_value: 10000, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatusIn([200, 201])],
  }),
  makeReq({
    name: "TC-FR17-14: min_order_amount = -1 -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "MINNEG_{{runId}}", type: "fixed", discount_value: 10000, min_order_amount: -1, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-15a: max_uses_per_user = 0 (below >= 1) -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "USEZERO_{{runId}}", type: "percent", discount_value: 10, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 0 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-15b: max_uses_per_user = -1 -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "USENEG_{{runId}}", type: "percent", discount_value: 10, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: -1 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-16: max_uses_per_user float (1.5) -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "USEFLT_{{runId}}", type: "percent", discount_value: 10, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 1.5 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-17a: expired_at wrong format DD-MM-YYYY -> 400 [Assumption]",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "BADDT1_{{runId}}", type: "percent", discount_value: 10, min_order_amount: 0, expired_at: "31-12-2099", max_uses_per_user: 1 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-17b: expired_at non-date string -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "BADDT2_{{runId}}", type: "percent", discount_value: 10, min_order_amount: 0, expired_at: "invalid-date", max_uses_per_user: 1 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-18a: expired_at invalid calendar date 2025-02-30 -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "FEB30_{{runId}}", type: "percent", discount_value: 10, min_order_amount: 0, expired_at: "2025-02-30", max_uses_per_user: 1 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-18b: expired_at empty string -> 400",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "EMPDT_{{runId}}", type: "percent", discount_value: 10, min_order_amount: 0, expired_at: "", max_uses_per_user: 1 },
    tests: [assertStatus(400)],
  }),
  makeReq({
    name: "TC-FR17-19: DELETE non-existent id 999999 -> 404",
    method: "DELETE",
    urlPath: "/api/admin/coupons/999999",
    auth: "admin",
    tests: [assertStatus(404)],
  }),
  makeReq({
    name: "TC-FR17-20a: DELETE non-numeric id 'abc' -> 4xx",
    method: "DELETE",
    urlPath: "/api/admin/coupons/abc",
    auth: "admin",
    tests: [assertStatusIn([400, 404]), assertNot5xx()],
  }),
  makeReq({
    name: "TC-FR17-20b: DELETE negative id -5 -> 4xx",
    method: "DELETE",
    urlPath: "/api/admin/coupons/-5",
    auth: "admin",
    tests: [assertStatusIn([400, 404]), assertNot5xx()],
  }),

  // B. State Transitions (8)
  makeReq({
    name: "TC-FR17-21 (Step 1): State Not Exists -> Active (Create LIFE01)",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "LIFE01_{{runId}}", type: "percent", discount_value: 10, min_order_amount: 100000, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [
      assertStatusIn([200, 201]),
      `pm.environment.set("life01Id", pm.response.json().id);`,
    ],
  }),
  makeReq({
    name: "TC-FR17-21 (Step 2): Verify LIFE01 visible in GET /api/coupons",
    method: "GET",
    urlPath: "/api/coupons",
    auth: "admin",
    tests: [
      assertStatus(200),
      `pm.test("LIFE01 appears in list", () => { const code = "LIFE01_" + pm.environment.get("runId"); pm.expect(pm.response.json().some(c => c.code === code)).to.be.true; });`,
    ],
  }),
  makeReq({
    name: "TC-FR17-22: State Active -> Reject duplicate code 'SAVE10'",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "SAVE10", type: "percent", discount_value: 10, min_order_amount: 100000, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatusIn([400, 409], "Reject duplicate code with 400/409 (not 500)")],
  }),
  makeReq({
    name: "TC-FR17-23: State Active -> Reject case-insensitive duplicate 'save10' [Assumption]",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "save10", type: "percent", discount_value: 10, min_order_amount: 100000, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatusIn([400, 409])],
  }),
  makeReq({
    name: "TC-FR17-24 (Step 1): State Active -> Deleted (Delete LIFE01)",
    method: "DELETE",
    urlPath: "/api/admin/coupons/{{life01Id}}",
    auth: "admin",
    tests: [assertStatus(200)],
  }),
  makeReq({
    name: "TC-FR17-24 (Step 2): Verify LIFE01 removed from GET /api/coupons",
    method: "GET",
    urlPath: "/api/coupons",
    auth: "admin",
    tests: [
      assertStatus(200),
      `pm.test("LIFE01 no longer in list", () => { const code = "LIFE01_" + pm.environment.get("runId"); pm.expect(pm.response.json().some(c => c.code === code)).to.be.false; });`,
    ],
  }),
  makeReq({
    name: "TC-FR17-25: State Deleted -> Double Delete -> 404",
    method: "DELETE",
    urlPath: "/api/admin/coupons/{{life01Id}}",
    auth: "admin",
    tests: [assertStatus(404, "Second delete must return 404")],
  }),
  makeReq({
    name: "TC-FR17-26: Deleted coupon rejected by POST /api/apply-coupon (C1)",
    urlPath: "/api/apply-coupon",
    auth: "user",
    body: { code: "LIFE01_{{runId}}", total_amount: 500000, user_id: 2 },
    tests: [assertStatusIn([400, 404])],
  }),
  makeReq({
    name: "TC-FR17-27: State Deleted -> Re-create same code LIFE01",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "LIFE01_{{runId}}", type: "percent", discount_value: 10, min_order_amount: 100000, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatusIn([200, 201])],
  }),
  makeReq({
    name: "EXT-FR17-06 (Setup A): [Human-Ext #5] Create ISO-A",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "ISO_A_{{runId}}", type: "fixed", discount_value: 10000, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatusIn([200, 201]), `pm.environment.set("isoAId", pm.response.json().id);`],
  }),
  makeReq({
    name: "EXT-FR17-06 (Setup B): [Human-Ext #5] Create ISO-B",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "ISO_B_{{runId}}", type: "fixed", discount_value: 20000, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatusIn([200, 201]), `pm.environment.set("isoBId", pm.response.json().id);`],
  }),
  makeReq({
    name: "EXT-FR17-06 (Delete A): [Human-Ext #5] Delete ISO-A",
    method: "DELETE",
    urlPath: "/api/admin/coupons/{{isoAId}}",
    auth: "admin",
    tests: [assertStatus(200)],
  }),
  makeReq({
    name: "EXT-FR17-06 (Verify): ISO-A gone, ISO-B and SAVE10 intact",
    method: "GET",
    urlPath: "/api/coupons",
    auth: "admin",
    tests: [
      assertStatus(200),
      `pm.test("Isolation preserved: ISO-A gone, ISO-B & SAVE10 intact", () => { const list = pm.response.json(); const rid = pm.environment.get("runId"); pm.expect(list.some(c => c.code === "ISO_A_" + rid)).to.be.false; pm.expect(list.some(c => c.code === "ISO_B_" + rid)).to.be.true; pm.expect(list.some(c => c.code === "SAVE10")).to.be.true; });`,
    ],
  }),

  // C. Security (11)
  makeReq({
    name: "TC-FR17-28: SEC-02 GET /api/coupons without token -> 401",
    method: "GET",
    urlPath: "/api/coupons",
    auth: "none",
    tests: [assertStatus(401)],
  }),
  makeReq({
    name: "TC-FR17-29a: SEC-02 POST /api/admin/coupons without token -> 401",
    urlPath: "/api/admin/coupons",
    auth: "none",
    body: { code: "NOAUTH_{{runId}}", type: "percent", discount_value: 10, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatus(401)],
  }),
  makeReq({
    name: "TC-FR17-29b: SEC-02 DELETE /api/admin/coupons/1 without token -> 401",
    method: "DELETE",
    urlPath: "/api/admin/coupons/1",
    auth: "none",
    tests: [assertStatus(401)],
  }),
  makeReq({
    name: "TC-FR17-30: SEC-03 Regular user GET /api/coupons -> 403 Forbidden",
    method: "GET",
    urlPath: "/api/coupons",
    auth: "user",
    tests: [assertStatus(403, "SEC-03: Regular user must get 403")],
  }),
  makeReq({
    name: "TC-FR17-31: SEC-03 Regular user POST /api/admin/coupons -> 403 Forbidden",
    urlPath: "/api/admin/coupons",
    auth: "user",
    body: { code: "HACK99_{{runId}}", type: "percent", discount_value: 99, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 99 },
    tests: [assertStatus(403, "SEC-03: Regular user must get 403")],
  }),
  makeReq({
    name: "TC-FR17-32: SEC-03 Regular user DELETE /api/admin/coupons/{{isoBId}} -> 403 Forbidden",
    method: "DELETE",
    urlPath: "/api/admin/coupons/{{isoBId}}",
    auth: "user",
    tests: [assertStatus(403, "SEC-03: Regular user must get 403")],
  }),
  makeReq({
    name: "TC-FR17-33: SEC-02/03 Tampered JWT payload (role='admin') -> 401/403",
    urlPath: "/api/admin/coupons",
    auth: "custom",
    customAuth: "Bearer {{tamperedToken}}",
    pre: [
      `const parts = (pm.environment.get("userToken") || "a.b.c").split(".");`,
      `const fakePayload = CryptoJS.enc.Base64.stringify(CryptoJS.enc.Utf8.parse(JSON.stringify({ id: 2, role: "admin" }))).replace(/=+$/,"").replace(/\\+/g,"-").replace(/\\//g,"_");`,
      `pm.environment.set("tamperedToken", parts[0] + "." + fakePayload + "." + parts[2]);`,
    ],
    body: { code: "FORGED_{{runId}}", type: "percent", discount_value: 50, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertStatusIn([401, 403])],
  }),
  makeReq({
    name: "TC-FR17-34a: SEC-05 SQL Injection in POST coupon code",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "SQLI_{{runId}}'; DROP TABLE coupons;--", type: "percent", discount_value: 10, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertNot5xx(), assertNoStackTrace()],
  }),
  makeReq({
    name: "TC-FR17-34b: SEC-05 SQL Injection in DELETE :id (URL-encoded)",
    method: "DELETE",
    urlPath: "/api/admin/coupons/1%20OR%201=1",
    auth: "admin",
    tests: [assertNot5xx(), assertNoStackTrace()],
  }),
  makeReq({
    name: "TC-FR17-34 (Verify): coupons table & SAVE10 intact",
    method: "GET",
    urlPath: "/api/coupons",
    auth: "admin",
    tests: [
      assertStatus(200),
      `pm.test("coupons table intact with SAVE10", () => { pm.expect(pm.response.json().some(c => c.code === "SAVE10")).to.be.true; });`,
    ],
  }),
  makeReq({
    name: "TC-FR17-35: SEC-04 XSS payload in coupon code (API JSON check)",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "<script>alert('{{runId}}')</script>", type: "percent", discount_value: 10, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [assertNot5xx(), assertJsonCT()],
  }),
  makeReq({
    name: "EXT-FR17-02: [Human-Ext #4] Mass Assignment id=1, is_active=0",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { id: 1, is_active: 0, used_count: -100, code: "MASS01_{{runId}}", type: "percent", discount_value: 10, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [
      assertStatusIn([200, 201]),
      `pm.test("New id != 1", () => { pm.expect(pm.response.json().id).to.not.eql(1); });`,
    ],
  }),

  // D. Schema Validation (5)
  makeReq({
    name: "TC-FR17-36: GET /api/coupons array & item schema",
    method: "GET",
    urlPath: "/api/coupons",
    auth: "admin",
    tests: [
      assertStatus(200),
      assertJsonCT(),
      `pm.test("Array of coupons with valid item schema", () => { const arr = pm.response.json(); pm.expect(arr).to.be.an("array").that.is.not.empty; const c = arr.find(x => x.code === "SAVE10"); pm.expect(c).to.be.an("object"); pm.expect(c.id).to.be.a("number"); pm.expect(c.code).to.be.a("string"); pm.expect(c.type).to.be.oneOf(["percent","fixed"]); pm.expect(c.discount_value).to.be.a("number"); pm.expect(c.min_order_amount).to.be.a("number"); pm.expect(c.expired_at).to.be.a("string"); pm.expect(c.max_uses_per_user).to.be.a("number"); });`,
    ],
  }),
  makeReq({
    name: "TC-FR17-37: POST /api/admin/coupons response schema [Spec Gap SG-03]",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: { code: "SCHEMA_{{runId}}", type: "percent", discount_value: 15, min_order_amount: 100000, expired_at: "2099-12-31", max_uses_per_user: 1 },
    tests: [
      assertStatus(200),
      assertJsonCT(),
      `pm.test("Exact 2 keys: message & id", () => { const d = pm.response.json(); pm.expect(Object.keys(d).sort()).to.eql(["id","message"]); pm.expect(d.message).to.eql("Coupon created"); pm.expect(d.id).to.be.a("number").and.above(0); pm.environment.set("schemaCouponId", d.id); });`,
    ],
  }),
  makeReq({
    name: "TC-FR17-38: DELETE /api/admin/coupons/:id response schema",
    method: "DELETE",
    urlPath: "/api/admin/coupons/{{schemaCouponId}}",
    auth: "admin",
    tests: [
      assertStatus(200),
      assertJsonCT(),
      `pm.test("Message is 'Coupon deleted'", () => { pm.expect(pm.response.json().message).to.eql("Coupon deleted"); });`,
    ],
  }),
  makeReq({
    name: "TC-FR17-39a: Error schema on empty body {}",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    body: {},
    tests: [assertStatus(400), assertJsonCT(), assertNoStackTrace()],
  }),
  makeReq({
    name: "TC-FR17-39b: Error schema on malformed JSON",
    urlPath: "/api/admin/coupons",
    auth: "admin",
    rawBody: '{"code":"BROKEN",',
    tests: [assertStatus(400), assertNoStackTrace()],
  }),
];

// Build Main Collection
const mainCollection = {
  info: {
    _postman_id: "23120073-hw06-eshop-api-tests",
    name: "EShop SUT — HW06 API Tests (FR-01, FR-08, FR-17) [23120073]",
    description:
      "Official Postman Collection covering 136 finalized test cases across FR-01 (POST /api/register), FR-08 (POST /api/checkout), and FR-17 (Coupon CRUD), including 5 Human Extension cases and automatic X-Student-Id header injection.",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
  },
  event: [
    {
      listen: "prerequest",
      script: {
        type: "text/javascript",
        exec: [
          `const sid = pm.environment.get("studentId") || "23120073";`,
          `pm.request.headers.upsert({ key: "X-Student-Id", value: sid });`,
          `if (!pm.environment.get("runId")) { pm.environment.set("runId", Date.now().toString()); }`,
          `console.log("[Pre-request] X-Student-Id: " + sid + " | " + pm.request.method + " " + pm.request.url.toString());`,
        ],
      },
    },
    {
      listen: "test",
      script: {
        type: "text/javascript",
        exec: [
          `pm.test("Response time < 2000ms", () => { pm.expect(pm.response.responseTime).to.be.below(2000); });`,
        ],
      },
    },
  ],
  item: [
    { name: "00 - Setup (Auth Tokens)", item: setupItems },
    { name: "01 - FR-01 Account Registration (POST /api/register)", item: fr01Items },
    { name: "02 - FR-08 Checkout (POST /api/checkout)", item: fr08Items },
    { name: "03 - FR-17 Coupon CRUD (GET/POST/DELETE)", item: fr17Items },
  ],
};

// Build Environment
const environment = {
  id: "23120073-hw06-eshop-env",
  name: "EShop Local (localhost:3000) — 23120073",
  values: [
    { key: "baseUrl", value: "http://localhost:3000", enabled: true },
    { key: "studentId", value: "23120073", enabled: true },
    { key: "adminEmail", value: "admin@eshop.com", enabled: true },
    { key: "adminPassword", value: "Admin123!", enabled: true },
    { key: "userEmail", value: "test@eshop.com", enabled: true },
    { key: "userPassword", value: "Test1234!", enabled: true },
    { key: "jwtSecret", value: "super_secret_key_that_should_not_be_here", enabled: true },
  ],
  _postman_variable_scope: "environment",
};

// Build Bonus Data-Driven Collection + CSV (Postman Collection Runner feature)
const ddCollection = {
  info: {
    _postman_id: "23120073-hw06-eshop-datadriven",
    name: "EShop SUT — FR-01 Data-Driven Runner [23120073]",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
  },
  event: mainCollection.event,
  item: [
    makeReq({
      name: "DD-FR01: Register with CSV row ({{caseId}})",
      urlPath: "/api/register",
      body: {
        name: "{{name}}",
        email: "{{emailPrefix}}_{{runId}}@{{emailDomain}}",
        password: "{{password}}",
      },
      tests: [
        `const exp = Number(pm.iterationData.get("expectedStatus"));`,
        `pm.test("[" + pm.iterationData.get("caseId") + "] Expected HTTP " + exp, () => { pm.response.to.have.status(exp); });`,
      ],
    }),
  ],
};

const ddCsv = [
  "caseId,name,emailPrefix,emailDomain,password,expectedStatus",
  "DD-01,Valid User,dd01,domain.com,Password123!,200",
  "DD-02,Min 8-char PW,dd02,domain.com,Abc123!@,200",
  "DD-03,7-char PW (Below Min),dd03,domain.com,Ab123!@,400",
  "DD-04,No Uppercase PW,dd04,domain.com,password123!,400",
  "DD-05,No Lowercase PW,dd05,domain.com,PASSWORD123!,400",
  "DD-06,No Digit PW,dd06,domain.com,Password!@$,400",
  "DD-07,No Special Char PW,dd07,domain.com,Password1234,400",
].join("\n") + "\n";

fs.writeFileSync(
  path.join(outDir, "eshop_api_tests_23120073.postman_collection.json"),
  JSON.stringify(mainCollection, null, 2),
  "utf8"
);
fs.writeFileSync(
  path.join(outDir, "eshop_local.postman_environment.json"),
  JSON.stringify(environment, null, 2),
  "utf8"
);
fs.writeFileSync(
  path.join(outDir, "eshop_fr01_datadriven.postman_collection.json"),
  JSON.stringify(ddCollection, null, 2),
  "utf8"
);
fs.writeFileSync(
  path.join(outDir, "fr01_password_bva_data.csv"),
  ddCsv,
  "utf8"
);

console.log("Generated Postman artifacts successfully in:", outDir);
console.log(
  "Request counts -> Setup:",
  setupItems.length,
  "| FR-01:",
  fr01Items.length,
  "| FR-08:",
  fr08Items.length,
  "| FR-17:",
  fr17Items.length,
  "| Total requests:",
  setupItems.length + fr01Items.length + fr08Items.length + fr17Items.length
);
