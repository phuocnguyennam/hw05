import { Page, Locator, Response } from '@playwright/test';
import { API_URL } from '../fixtures/base';

export type CartItemSpec = { productId: number; quantity: number };

/**
 * Page Object – luồng thêm sản phẩm vào giỏ và trang Thanh toán (/checkout).
 *
 * Lưu ý điều kiện tiên quyết:
 *  - CartContext lưu giỏ trong React state (không lưu localStorage), nên phải
 *    điều hướng nội bộ (click link SPA) sau khi thêm sản phẩm thay vì page.goto()
 *    nếu muốn giữ giỏ hàng.
 *  - ProductDetail.jsx có bug cố ý ở FR-06: lần click đầu tiên vào "Thêm vào
 *    giỏ hàng" bị bỏ qua. Helper addProductToCart xử lý việc này để test FR-08
 *    không bị kẹt ở bước chuẩn bị dữ liệu.
 */
export class CheckoutPage {
  readonly page: Page;
  readonly productItems: Locator;
  readonly totalInput: Locator;
  readonly totalSummaryText: Locator;
  readonly submitButton: Locator;
  readonly successHeading: Locator;
  readonly cartNavLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.productItems = page.locator('main ul li');
    this.totalInput = page.locator('main input[type="number"]').first();
    this.totalSummaryText = page.locator('main').getByText(/Tổng thanh toán:/i);
    this.submitButton = page.getByRole('button', { name: /Xác Nhận Thanh Toán/i });
    this.successHeading = page.getByRole('heading', { name: /Thanh toán thành công/i });
    this.cartNavLink = page.locator('header nav').getByRole('link', { name: /Giỏ hàng/i });
  }

  /**
   * Thêm 1 sản phẩm vào giỏ qua giao diện SPA (giữ nguyên React state).
   * Dùng điều hướng bằng click link sản phẩm trên trang chủ để không reload SPA.
   */
  async addProductViaUI(productId: number, quantity: number) {
    const productLink = this.page.locator(`a[href="/product/${productId}"]`).first();
    if (!(await productLink.isVisible())) {
      await this.page.locator('header a[href="/"]').click();
      await productLink.waitFor({ state: 'visible' });
    }
    await productLink.click();

    const qtyInput = this.page.locator('main input[type="number"]').first();
    await qtyInput.waitFor({ state: 'visible' });
    await qtyInput.fill(String(quantity));

    const addBtn = this.page.getByRole('button', { name: /Thêm vào giỏ hàng|Đã thêm/i });
    // Xử lý bug FR-06 (lần click đầu không thêm): click cho đến khi nút đổi sang "Đã thêm"
    await addBtn.click();
    if ((await addBtn.textContent())?.trim() !== 'Đã thêm') {
      await addBtn.click();
    }
    await this.page.getByRole('button', { name: 'Đã thêm' }).waitFor({ state: 'visible' });
  }

  /** Thêm danh sách sản phẩm và đi tới /checkout qua SPA. */
  async prepareCartAndGoToCheckout(items: CartItemSpec[], viaCartButton = true) {
    for (const item of items) {
      await this.addProductViaUI(item.productId, item.quantity);
    }
    if (viaCartButton) {
      await this.cartNavLink.click();
      await this.page.getByRole('button', { name: /Tiến hành thanh toán/i }).click();
    } else {
      // Điều hướng SPA không mất cart khi test trường hợp chưa đăng nhập
      await this.page.evaluate(() => {
        window.history.pushState({}, '', '/checkout');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
    }
    await this.submitButton.waitFor({ state: 'visible' });
  }

  async submitCheckoutAndWaitApi(): Promise<Response> {
    const [res] = await Promise.all([
      this.page.waitForResponse((r) => r.url() === `${API_URL}/checkout` && r.request().method() === 'POST'),
      this.submitButton.click(),
    ]);
    return res;
  }
}
