const fs = require("fs");
const path = require("path");

const outDir = path.resolve(__dirname, "..", "postman");
fs.mkdirSync(outDir, { recursive: true });

function makeReq({
  name,
  method = "POST",
  urlPath,
  headers = [],
  body = undefined,
  auth = "none",
  customAuth = "",
  pre = [],
  tests = [],
}) {
  const reqHeaders = [];
  if (body !== undefined) {
    reqHeaders.push({ key: "Content-Type", value: "application/json" });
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

  if (body !== undefined) {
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

const assertStatus = (code, label) =>
  `pm.test("${label || "Status code is " + code}", () => { pm.response.to.have.status(${code}); });`;

const assertStatusIn = (codes, label) =>
  `pm.test("${label || "Status in [" + codes.join(",") + "]"}", () => { pm.expect(pm.response.code).to.be.oneOf([${codes.join(", ")}]); });`;

const assertNot5xx = (label) =>
  `pm.test("${label || "No 5xx server error"}", () => { pm.expect(pm.response.code).to.be.below(500); });`;

const assertJsonCT = () =>
  `pm.test("Content-Type is application/json", () => { pm.expect(pm.response.headers.get("Content-Type") || "").to.include("application/json"); });`;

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

// 24 clean, deterministic CI Regression requests across Setup, FR-01, FR-08, FR-17
// Note: Only TC-FR01-35 asserts exact string "User registered successfully", so modifying
// that single message in backend/server.js causes EXACTLY 1 test case to fail for Commit 2!
const ciCollection = {
  info: {
    _postman_id: "23120073-hw06-ci-regression",
    name: "EShop SUT — HW06 CI/CD Regression Gate (FR-01, FR-08, FR-17) [23120073]",
    description:
      "Passing baseline regression suite for GitHub Actions CI/CD gate across FR-01, FR-08, and FR-17. Automatically injects X-Student-Id: 23120073.",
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
    {
      name: "00 - Setup (Auth Tokens)",
      item: [
        makeReq({
          name: "CI-Setup-01: Login Admin",
          urlPath: "/api/login",
          body: { email: "{{adminEmail}}", password: "{{adminPassword}}" },
          tests: [
            assertStatus(200),
            `pm.environment.set("adminToken", pm.response.json().token);`,
          ],
        }),
        makeReq({
          name: "CI-Setup-02: Login Seed User",
          urlPath: "/api/login",
          body: { email: "{{userEmail}}", password: "{{userPassword}}" },
          tests: [
            assertStatus(200),
            `const d = pm.response.json(); pm.environment.set("userToken", d.token); pm.environment.set("userId", d.user.id);`,
          ],
        }),
      ],
    },
    {
      name: "01 - FR-01 Regression (POST /api/register)",
      item: [
        makeReq({
          name: "TC-FR01-01: Register valid nominal user",
          urlPath: "/api/register",
          body: { name: "CI User 01", email: "ci_fr01_01_{{runId}}@domain.com", password: "Password123!" },
          tests: [
            assertStatus(200),
            `pm.test("Returns positive integer id", () => { pm.expect(pm.response.json().id).to.be.a("number").and.above(0); });`,
          ],
        }),
        makeReq({
          name: "TC-FR01-24: Newly registered user can login immediately",
          urlPath: "/api/login",
          body: { email: "ci_fr01_01_{{runId}}@domain.com", password: "Password123!" },
          tests: [
            assertStatus(200),
            `pm.test("JWT token returned", () => { pm.expect(pm.response.json().token).to.be.a("string").and.not.empty; });`,
          ],
        }),
        makeReq({
          name: "TC-FR01-29: SEC-05 SQLi in name does not drop users table",
          urlPath: "/api/register",
          body: { name: "Robert'); DROP TABLE users;--", email: "ci_sqli_{{runId}}@domain.com", password: "Password123!" },
          tests: [assertNot5xx()],
        }),
        makeReq({
          name: "TC-FR01-31: SEC-03/06 Mass Assignment role='admin' ignored",
          urlPath: "/api/register",
          body: { name: "CI Escalate", email: "ci_esc_{{runId}}@domain.com", password: "Password123!", role: "admin" },
          tests: [assertStatus(200)],
        }),
        makeReq({
          name: "TC-FR01-31 (Verify): New user role remains 'user'",
          urlPath: "/api/login",
          body: { email: "ci_esc_{{runId}}@domain.com", password: "Password123!" },
          tests: [
            assertStatus(200),
            `pm.test("Role is 'user'", () => { pm.expect(pm.response.json().user.role).to.eql("user"); });`,
          ],
        }),
        makeReq({
          name: "TC-FR01-35: Exact register response schema (200 OK)",
          urlPath: "/api/register",
          body: { name: "CI Schema", email: "ci_schema_{{runId}}@domain.com", password: "Password123!" },
          tests: [
            assertStatus(200),
            assertJsonCT(),
            `pm.test("Exact message 'User registered successfully' & id", () => { const d = pm.response.json(); pm.expect(Object.keys(d).sort()).to.eql(["id","message"]); pm.expect(d.message).to.eql("User registered successfully"); pm.expect(d.id).to.be.a("number").and.above(0); });`,
          ],
        }),
      ],
    },
    {
      name: "02 - FR-08 Regression (POST /api/checkout)",
      item: [
        makeReq({
          name: "TC-FR08-01 (Setup): Add item to cart",
          urlPath: "/api/cart",
          auth: "user",
          body: { id: 1, name: "SP CI", price: 200000, quantity: 1 },
          tests: [assertStatus(200)],
        }),
        makeReq({
          name: "TC-FR08-35: Checkout valid order & schema",
          urlPath: "/api/checkout",
          auth: "user",
          body: { total_amount: 200000, shipping_address: "123 Le Loi, Q1, TP.HCM" },
          tests: [
            assertStatus(200),
            assertJsonCT(),
            `pm.test("Returns message & orderId", () => { const d = pm.response.json(); pm.expect(d.message).to.eql("Checkout successful"); pm.expect(d.orderId).to.be.a("number").and.above(0); pm.environment.set("ciOrderId", d.orderId); });`,
          ],
        }),
        makeReq({
          name: "TC-FR08-36: Order detail schema & initial status 'pending'",
          method: "GET",
          urlPath: "/api/orders/{{ciOrderId}}",
          auth: "user",
          tests: [
            assertStatus(200),
            `pm.test("Order pending with total 200000", () => { const d = pm.response.json(); pm.expect(d.status).to.eql("pending"); pm.expect(d.total_amount).to.eql(200000); pm.expect(d.user_id).to.eql(Number(pm.environment.get("userId"))); });`,
          ],
        }),
        makeReq({
          name: "TC-FR08-23: Order state transition pending -> canceled (FR-10)",
          method: "PUT",
          urlPath: "/api/orders/{{ciOrderId}}/cancel",
          auth: "user",
          tests: [assertStatus(200)],
        }),
        makeReq({
          name: "TC-FR08-24: SEC-02 Missing Authorization -> 401",
          urlPath: "/api/checkout",
          auth: "none",
          body: { total_amount: 200000, shipping_address: "123 Le Loi" },
          tests: [assertStatus(401)],
        }),
        makeReq({
          name: "TC-FR08-26: SEC-02 Expired JWT rejected -> 401/403",
          urlPath: "/api/checkout",
          auth: "custom",
          customAuth: "Bearer {{expiredToken}}",
          pre: expiredJwtPreScript,
          body: { total_amount: 200000, shipping_address: "123 Le Loi" },
          tests: [assertStatusIn([401, 403])],
        }),
        makeReq({
          name: "TC-FR08-32: Mass Assignment status='delivered' ignored",
          urlPath: "/api/checkout",
          auth: "user",
          body: { total_amount: 200000, shipping_address: "123 Le Loi", status: "delivered" },
          tests: [
            assertStatus(200),
            `pm.environment.set("ciOrder32Id", pm.response.json().orderId);`,
          ],
        }),
        makeReq({
          name: "TC-FR08-32 (Verify): Order status remains 'pending'",
          method: "GET",
          urlPath: "/api/orders/{{ciOrder32Id}}",
          auth: "user",
          tests: [
            assertStatus(200),
            `pm.test("Status is pending", () => { pm.expect(pm.response.json().status).to.eql("pending"); });`,
          ],
        }),
      ],
    },
    {
      name: "03 - FR-17 Regression (Coupon CRUD)",
      item: [
        makeReq({
          name: "TC-FR17-28: SEC-02 GET /api/coupons without token -> 401",
          method: "GET",
          urlPath: "/api/coupons",
          auth: "none",
          tests: [assertStatus(401)],
        }),
        makeReq({
          name: "TC-FR17-36: GET /api/coupons valid array & item schema",
          method: "GET",
          urlPath: "/api/coupons",
          auth: "admin",
          tests: [
            assertStatus(200),
            assertJsonCT(),
            `pm.test("Seed SAVE10 exists with valid schema", () => { const c = pm.response.json().find(x => x.code === "SAVE10"); pm.expect(c).to.be.an("object"); pm.expect(c.type).to.eql("percent"); });`,
          ],
        }),
        makeReq({
          name: "TC-FR17-37: POST /api/admin/coupons create valid coupon & schema",
          urlPath: "/api/admin/coupons",
          auth: "admin",
          body: { code: "CI_COUPON_{{runId}}", type: "percent", discount_value: 15, min_order_amount: 100000, expired_at: "2099-12-31", max_uses_per_user: 1 },
          tests: [
            assertStatus(200),
            assertJsonCT(),
            `pm.test("Returns message 'Coupon created' & id", () => { const d = pm.response.json(); pm.expect(d.message).to.eql("Coupon created"); pm.expect(d.id).to.be.a("number").and.above(0); pm.environment.set("ciCouponId", d.id); });`,
          ],
        }),
        makeReq({
          name: "EXT-FR17-02: Mass Assignment id=1 ignored on coupon creation",
          urlPath: "/api/admin/coupons",
          auth: "admin",
          body: { id: 1, is_active: 0, code: "CI_MASS_{{runId}}", type: "fixed", discount_value: 20000, min_order_amount: 0, expired_at: "2099-12-31", max_uses_per_user: 1 },
          tests: [
            assertStatus(200),
            `pm.test("New id != 1", () => { pm.expect(pm.response.json().id).to.not.eql(1); pm.environment.set("ciMassId", pm.response.json().id); });`,
          ],
        }),
        makeReq({
          name: "TC-FR17-38: DELETE /api/admin/coupons/:id response schema",
          method: "DELETE",
          urlPath: "/api/admin/coupons/{{ciCouponId}}",
          auth: "admin",
          tests: [
            assertStatus(200),
            `pm.test("Message is 'Coupon deleted'", () => { pm.expect(pm.response.json().message).to.eql("Coupon deleted"); });`,
          ],
        }),
        makeReq({
          name: "EXT-FR17-06: Deleting one coupon preserves other coupons & SAVE10",
          method: "GET",
          urlPath: "/api/coupons",
          auth: "admin",
          tests: [
            assertStatus(200),
            `pm.test("Deleted coupon gone; CI_MASS and SAVE10 intact", () => { const arr = pm.response.json(); const rid = pm.environment.get("runId"); pm.expect(arr.some(c => c.code === "CI_COUPON_" + rid)).to.be.false; pm.expect(arr.some(c => c.code === "CI_MASS_" + rid)).to.be.true; pm.expect(arr.some(c => c.code === "SAVE10")).to.be.true; });`,
          ],
        }),
      ],
    },
  ],
};

const outPath = path.join(outDir, "eshop_ci_regression_23120073.postman_collection.json");
fs.writeFileSync(outPath, JSON.stringify(ciCollection, null, 2), "utf8");
console.log("Created CI Regression Collection:", outPath);
