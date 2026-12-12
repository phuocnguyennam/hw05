import { test, expect, registerUser, uniqueEmail, API_URL } from '../fixtures/base';
import { LoginPage } from '../pages/LoginPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import data from '../data/fr08_checkout.json';

/**
 * FR-08 – Thanh toán (Checkout) – frontend-web
 * Dữ liệu: data/fr08_checkout.json
 *
 * Mẫu assertion sử dụng:
 *  (1) toBeVisible / toContainText    – thông báo thành công, danh sách SP, định dạng tiền
 *  (2) expect(response.status())      – mã HTTP API /checkout (200/401/403)
 *  (3) toHaveCount                    – số dòng sản phẩm, số thẻ <h1>
 *  (4) toHaveValue / toBeDisabled     – tổng tiền tự tính và không cho sửa
 *  (5) API verification (GET orders)  – đối chiếu total_amount lưu trong CSDL
 *  (6) evaluate(getComputedStyle)     – kiểm tra màu xanh dương nút tích cực
 */

type Product = { id: number; name: string; price: number };

async function fetchProductsMap(request: import('@playwright/test').APIRequestContext): Promise<Map<number, Product>> {
  const res = await request.get(`${API_URL}/products`);
  expect(res.ok()).toBeTruthy();
  const list = (await res.json()) as Product[];
  return new Map(list.map((p) => [p.id, p]));
}

async function loginViaUI(
  page: import('@playwright/test').Page,
  request: import('@playwright/test').APIRequestContext,
  prefix: string,
  browserName: string,
) {
  const user = await registerUser(request, uniqueEmail(prefix, browserName), data.defaults.password);
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  const res = await loginPage.login(user.email, user.password);
  expect(res.status()).toBe(200);
  await expect(page).toHaveURL(/\/$/);
  const { token } = await res.json();
  return { user, token: token as string };
}

test.describe('FR-08 Thanh toán (Checkout)', () => {
  test.beforeEach(() => {
    test.info().annotations.push({ type: 'Feature', description: data.feature });
  });
  // ---------- Luồng thanh toán theo trạng thái đăng nhập (TC-FR08-01..03) ----------
  for (const tc of data.checkoutFlows) {
    test(`${tc.id} ${tc.title}`, { tag: [`@${tc.type}`, '@FR-08'] }, async ({ page, request, browserName }) => {
      test.info().annotations.push({ type: 'Partition', description: tc.partition });
      const checkoutPage = new CheckoutPage(page);

      if (tc.authMode === 'valid') {
        await loginViaUI(page, request, tc.id.toLowerCase(), browserName);
        await checkoutPage.prepareCartAndGoToCheckout(tc.items, true);
        const res = await checkoutPage.submitCheckoutAndWaitApi();
        expect(res.status()).toBe(tc.expectedStatus);
        await expect(checkoutPage.successHeading).toBeVisible();
      } else {
        // Bắt dialog alert nếu SUT báo lỗi qua window.alert
        const alerts: string[] = [];
        page.on('dialog', async (d) => {
          alerts.push(d.message());
          await d.dismiss();
        });

        await page.goto('/');
        if (tc.authMode === 'invalid' && tc.invalidToken) {
          await page.evaluate((t) => window.localStorage.setItem('token', t), tc.invalidToken);
          await page.reload();
        }
        await checkoutPage.prepareCartAndGoToCheckout(tc.items, false);
        const res = await checkoutPage.submitCheckoutAndWaitApi();
        const allowedStatuses = tc.authMode === 'invalid' ? [401, 403] : [tc.expectedStatus];
        expect(
          allowedStatuses,
          `API /checkout phải từ chối (${allowedStatuses.join('/')}) khi authMode=${tc.authMode}, thực tế: ${res.status()}`,
        ).toContain(res.status());
        await expect(checkoutPage.successHeading).not.toBeVisible();
      }
    });
  }

  // ---------- Tính tổng tiền tự động (TC-FR08-04..05) ----------
  for (const tc of data.totalCalculations) {
    test(`${tc.id} ${tc.title}`, { tag: [`@${tc.type}`, '@FR-08'] }, async ({ page, request, browserName }) => {
      test.info().annotations.push({ type: 'Partition', description: tc.partition });
      const products = await fetchProductsMap(request);
      const expectedTotal = tc.items.reduce((sum, i) => sum + (products.get(i.productId)?.price ?? 0) * i.quantity, 0);

      await loginViaUI(page, request, tc.id.toLowerCase(), browserName);
      const checkoutPage = new CheckoutPage(page);
      await checkoutPage.prepareCartAndGoToCheckout(tc.items, true);

      await expect(checkoutPage.totalInput).toHaveValue(String(expectedTotal));
      // Chuẩn hóa chữ số từ văn bản tổng tiền để tránh sai lệch locale giữa Node.js (vi-VN: 4.000.000) và trình duyệt (en-US: 4,000,000)
      const summaryText = await checkoutPage.totalSummaryText.innerText();
      const digitsOnly = summaryText.replace(/\D/g, '');
      expect(digitsOnly, `Tổng thanh toán hiển thị "${summaryText}" phải bằng ${expectedTotal}`).toBe(
        String(expectedTotal),
      );
    });
  }

  // ---------- Ô tổng tiền không được phép chỉnh sửa trực tiếp (TC-FR08-06) ----------
  test(`${data.readonlyTotalCheck.id} ${data.readonlyTotalCheck.title}`, { tag: ['@negative', '@FR-08'] }, async ({
    page,
    request,
    browserName,
  }) => {
    const tc = data.readonlyTotalCheck;
    test.info().annotations.push({ type: 'Partition', description: tc.partition });
    await loginViaUI(page, request, 'tc-fr08-06', browserName);
    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.prepareCartAndGoToCheckout(tc.items, true);

    const isEditable = await checkoutPage.totalInput.isEditable();
    expect(isEditable, 'Tổng tiền thanh toán không được phép chỉnh sửa trực tiếp (FR-08)').toBe(false);
  });

  // ---------- Danh sách sản phẩm hiển thị khớp giỏ hàng (TC-FR08-07) ----------
  test(`${data.itemListCheck.id} ${data.itemListCheck.title}`, { tag: ['@positive', '@FR-08'] }, async ({
    page,
    request,
    browserName,
  }) => {
    const tc = data.itemListCheck;
    test.info().annotations.push({ type: 'Partition', description: tc.partition });
    const products = await fetchProductsMap(request);

    await loginViaUI(page, request, 'tc-fr08-07', browserName);
    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.prepareCartAndGoToCheckout(tc.items, true);

    await expect(checkoutPage.productItems).toHaveCount(tc.items.length);
    for (let idx = 0; idx < tc.items.length; idx++) {
      const spec = tc.items[idx];
      const prod = products.get(spec.productId)!;
      await expect(checkoutPage.productItems.nth(idx)).toContainText(`${prod.name} x ${spec.quantity}`);
    }
  });

  // ---------- Backend phải tự tính lại tổng tiền, bỏ qua total_amount client gửi (TC-FR08-08) ----------
  test(`${data.serverRecalcCheck.id} ${data.serverRecalcCheck.title}`, { tag: ['@security', '@FR-08'] }, async ({
    page,
    request,
    browserName,
  }) => {
    const tc = data.serverRecalcCheck;
    test.info().annotations.push({ type: 'Partition', description: tc.partition });
    const products = await fetchProductsMap(request);
    const expectedTotal = tc.items.reduce((sum, i) => sum + (products.get(i.productId)?.price ?? 0) * i.quantity, 0);

    const { token } = await loginViaUI(page, request, 'tc-fr08-08', browserName);
    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.prepareCartAndGoToCheckout(tc.items, true);

    // Giả lập client sửa total_amount trong payload trước khi gửi lên backend
    await page.route(`${API_URL}/checkout`, async (route) => {
      const body = route.request().postDataJSON();
      body.total_amount = tc.tamperedTotal;
      await route.continue({ postData: JSON.stringify(body) });
    });

    const res = await checkoutPage.submitCheckoutAndWaitApi();
    expect(res.status()).toBe(200);
    const { orderId } = await res.json();

    const ordersRes = await request.get(`${API_URL}/orders/my-orders`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(ordersRes.ok()).toBeTruthy();
    const orders = (await ordersRes.json()) as Array<{ id: number; total_amount: number }>;
    const created = orders.find((o) => o.id === orderId);
    expect(created, 'Đơn hàng vừa tạo phải tồn tại trong lịch sử').toBeDefined();
    expect(
      created!.total_amount,
      `Backend phải lưu tổng tiền thật (${expectedTotal}), không chấp nhận total_amount=${tc.tamperedTotal} từ client`,
    ).toBe(expectedTotal);
  });

  // ---------- Giỏ hàng được xóa sau khi thanh toán thành công (TC-FR08-09) ----------
  test(`${data.cartClearCheck.id} ${data.cartClearCheck.title}`, { tag: ['@positive', '@FR-08'] }, async ({
    page,
    request,
    browserName,
  }) => {
    const tc = data.cartClearCheck;
    test.info().annotations.push({ type: 'Partition', description: tc.partition });
    await loginViaUI(page, request, 'tc-fr08-09', browserName);
    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.prepareCartAndGoToCheckout(tc.items, true);

    const res = await checkoutPage.submitCheckoutAndWaitApi();
    expect(res.status()).toBe(200);
    await expect(checkoutPage.successHeading).toBeVisible();

    // Quay lại giỏ hàng qua SPA (không reload) để kiểm tra state giỏ hàng thực tế
    await checkoutPage.cartNavLink.click();
    await expect(
      page.getByText(/Giỏ hàng của bạn đang trống/i),
      'Sau thanh toán thành công, giỏ hàng phải trống (FR-08)',
    ).toBeVisible();
  });

  // ---------- Kiểm tra GUI trên trang Thanh toán (TC-FR08-10..13) ----------
  for (const tc of data.guiChecks) {
    test(`${tc.id} ${tc.title}`, { tag: ['@gui', '@FR-08'] }, async ({ page, request, browserName }) => {
      test.info().annotations.push({ type: 'Căn cứ', description: tc.source });
      await loginViaUI(page, request, tc.id.toLowerCase(), browserName);
      const checkoutPage = new CheckoutPage(page);
      await checkoutPage.prepareCartAndGoToCheckout([{ productId: 5, quantity: 1 }], true);

      if (tc.check === 'breadcrumb') {
        const breadcrumb = page.locator('nav[aria-label*="breadcrumb" i], [class*="breadcrumb" i]');
        await expect(breadcrumb, 'Trang Thanh toán phải có Breadcrumb (FR-23)').toBeVisible();
      } else if (tc.check === 'currencyFormat') {
        const text = await checkoutPage.totalSummaryText.innerText();
        expect(text, 'Tiền tệ phải có phân cách hàng nghìn và ký hiệu ₫ (FR-21)').toMatch(/\d{1,3}([.,]\d{3})+.*₫/);
      } else if (tc.check === 'singleH1') {
        await expect(page.locator('h1'), 'Trang Thanh toán phải có đúng 1 thẻ <h1> (FR-21)').toHaveCount(1);
      } else if (tc.check === 'positiveButtonBlue') {
        const bg = await checkoutPage.submitButton.evaluate((el) => getComputedStyle(el).backgroundColor);
        const match = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        expect(match, `Không đọc được màu nền: ${bg}`).not.toBeNull();
        const [, r, g, b] = match!.map(Number);
        expect(b > r && b > g, `Nút tích cực phải dùng màu xanh dương (FR-21), thực tế: ${bg}`).toBe(true);
      }
    });
  }
});
