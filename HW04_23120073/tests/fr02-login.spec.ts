import { test, expect, registerUser, uniqueEmail, API_URL } from '../fixtures/base';
import { LoginPage } from '../pages/LoginPage';
import data from '../data/fr02_login.json';

/**
 * FR-02 – Đăng nhập & Khóa tài khoản (frontend-web)
 * Dữ liệu: data/fr02_login.json – mỗi bản ghi là 1 test case.
 *
 * Mẫu assertion sử dụng:
 *  (1) toHaveURL                       – điều hướng sau đăng nhập
 *  (2) toBeVisible                     – thông báo lỗi trên UI
 *  (3) expect(response.status())       – mã trạng thái API /login
 *  (4) expect.poll(localStorage)       – token được lưu phía client
 *  (5) toHaveAttribute                 – thuộc tính type của ô nhập
 *  (6) so sánh số học boundingBox      – vị trí thông báo lỗi so với nút submit
 *  (7) toHaveJSProperty                – trạng thái validity HTML5
 */

const VALID_PASSWORD = data.defaults.password;
const tokenOf = (page: import('@playwright/test').Page) =>
  page.evaluate(() => window.localStorage.getItem('token'));

test.describe('FR-02 Đăng nhập & Khóa tài khoản', () => {
  test.beforeEach(() => {
    test.info().annotations.push({ type: 'Feature', description: data.feature });
  });
  // ---------- Chuỗi lần đăng nhập (đơn lẻ, sai liên tiếp, khóa, hết khóa) ----------
  for (const tc of data.attemptSequences) {
    test(`${tc.id} ${tc.title}`, { tag: [`@${tc.type}`, '@FR-02'] }, async ({ page, request, browserName }) => {
      test.info().annotations.push({ type: 'Partition', description: tc.partition });
      const hasLongWait = tc.waitBeforeLastSec > 0;
      if (hasLongWait) test.setTimeout(60_000 + tc.waitBeforeLastSec * 1000);

      // Điều kiện tiên quyết: tài khoản riêng cho test này + trình duyệt này
      const user = await registerUser(request, uniqueEmail(tc.id.toLowerCase(), browserName), VALID_PASSWORD);
      const email = tc.emailOverride ?? user.email;

      const loginPage = new LoginPage(page);
      let lastResponse!: import('@playwright/test').Response;

      for (let i = 0; i < tc.attempts.length; i++) {
        const isLast = i === tc.attempts.length - 1;
        if (isLast && hasLongWait) {
          await test.step(`Chờ ${tc.waitBeforeLastSec} giây trước lần thử cuối`, async () => {
            await page.waitForTimeout(tc.waitBeforeLastSec * 1000); // chờ có chủ đích theo đặc tả 30 giây
          });
        }
        const password = tc.attempts[i] === 'VALID' ? VALID_PASSWORD : tc.attempts[i];
        await test.step(`Lần thử ${i + 1}: ${tc.attempts[i] === 'VALID' ? 'mật khẩu đúng' : `"${password}"`}`, async () => {
          await loginPage.goto();
          await page.evaluate(() => window.localStorage.removeItem('token'));
          lastResponse = await loginPage.login(email, password);
        });
      }

      if (tc.expected === 'success') {
        expect(lastResponse.status(), 'API /login phải trả 200 cho lần thử cuối').toBe(200);
        await expect(page).toHaveURL(/\/$/);
        await expect.poll(() => tokenOf(page), { message: 'JWT phải được lưu phía client' }).not.toBeNull();
      } else {
        const isLockedCase = tc.attempts[tc.attempts.length - 1] === 'VALID' && !tc.emailOverride;
        const expectedErrorStatus = isLockedCase ? 403 : 401;
        expect(
          lastResponse.status(),
          `API /login phải trả ${expectedErrorStatus} cho lần thử cuối (${isLockedCase ? 'tài khoản đang khóa' : 'sai thông tin'})`,
        ).toBe(expectedErrorStatus);
        await expect(loginPage.errorMessage).toBeVisible();
        await expect(page).toHaveURL(/\/login$/);
        expect(await tokenOf(page), 'Không được có token khi đăng nhập thất bại').toBeNull();
      }
    });
  }

  // ---------- Email sai định dạng: HTML5 phải chặn trước khi gửi ----------
  for (const tc of data.invalidEmailFormat) {
    test(`${tc.id} ${tc.title}`, { tag: [`@${tc.type}`, '@FR-02'] }, async ({ page }) => {
      test.info().annotations.push({ type: 'Partition', description: tc.partition });
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      let loginRequests = 0;
      page.on('request', (r) => {
        if (r.url() === `${API_URL}/login`) loginRequests++;
      });

      await loginPage.fill(tc.email, tc.password);
      await loginPage.submitButton.click();

      await expect(loginPage.emailInput, 'Ô email phải ở trạng thái invalid theo HTML5').toHaveJSProperty(
        'validity.valid',
        false,
      );
      expect(loginRequests, 'Không được gửi request /login khi email sai định dạng').toBe(0);
    });
  }

  // ---------- Token gửi kèm header Authorization ----------
  for (const tc of data.authHeader) {
    test(`${tc.id} ${tc.title}`, { tag: [`@${tc.type}`, '@FR-02'] }, async ({ page, request, browserName }) => {
      test.info().annotations.push({ type: 'Partition', description: tc.partition });
      const user = await registerUser(request, uniqueEmail('tc-fr02-11', browserName), VALID_PASSWORD);
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.fill(user.email, user.password);

      const protectedRequest = page.waitForRequest((r) => r.url().endsWith(tc.protectedEndpoint));
      const loginResponse = await loginPage.submitAndWaitForApi();
      expect(loginResponse.status()).toBe(200);
      const { token } = await loginResponse.json();

      const req = await protectedRequest;
      expect(req.headers()['authorization']).toBe(`Bearer ${token}`);
    });
  }

  // ---------- Thuộc tính type của ô nhập ----------
  for (const tc of data.fieldAttributes) {
    test(`${tc.id} ${tc.title}`, { tag: [`@${tc.type}`, '@FR-02'] }, async ({ page }) => {
      test.info().annotations.push({ type: 'Căn cứ', description: tc.source });
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      const field = tc.field === 'email' ? loginPage.emailInput : loginPage.passwordInput;
      await expect(field).toHaveAttribute(tc.attribute, tc.expectedValue);
    });
  }

  // ---------- Vị trí thông báo lỗi ----------
  for (const tc of data.errorPosition) {
    test(`${tc.id} ${tc.title}`, { tag: [`@${tc.type}`, '@FR-02'] }, async ({ page, request, browserName }) => {
      test.info().annotations.push({ type: 'Căn cứ', description: tc.source });
      const user = await registerUser(request, uniqueEmail('tc-fr02-14', browserName), VALID_PASSWORD);
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.login(user.email, tc.wrongPassword);
      await expect(loginPage.errorMessage).toBeVisible();

      const errorBox = await loginPage.errorMessage.boundingBox();
      const buttonBox = await loginPage.submitButton.boundingBox();
      expect(errorBox && buttonBox, 'Cần đo được vị trí cả hai phần tử').toBeTruthy();
      expect(
        errorBox!.y + errorBox!.height,
        'Cạnh dưới thông báo lỗi phải nằm trên cạnh trên nút submit',
      ).toBeLessThanOrEqual(buttonBox!.y);
    });
  }
});
