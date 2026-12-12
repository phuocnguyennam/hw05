import { Page, Locator, Response } from '@playwright/test';
import { API_URL } from '../fixtures/base';

/**
 * Page Object – trang Đăng nhập (frontend-web /login).
 *
 * Ghi chú locator: SUT không có data-testid, và <label> không gắn với <input>
 * (thiếu htmlFor/id) nên không dùng được getByLabel. Ta định vị ô nhập theo
 * khối <div> chứa nhãn tương ứng, chấp nhận cả nhãn hiện tại ("Username")
 * lẫn nhãn đúng đặc tả ("Email") để locator không vỡ khi SUT sửa nhãn.
 */
export class LoginPage {
  readonly page: Page;
  readonly form: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.form = page.locator('main form');
    this.emailInput = this.form
      .locator('div', { has: page.locator('label', { hasText: /email|username/i }) })
      .locator('input');
    this.passwordInput = this.form
      .locator('div', { has: page.locator('label', { hasText: /mật khẩu|password/i }) })
      .locator('input');
    this.submitButton = this.form.getByRole('button', { name: /sign in|đăng nhập/i });
    this.errorMessage = page.getByText(/đăng nhập thất bại|bị khóa|không đúng|invalid/i);
  }

  async goto() {
    await this.page.goto('/login');
    await this.emailInput.waitFor();
  }

  async fill(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
  }

  /** Gửi form và chờ phản hồi của API /login (thay vì chờ cứng). */
  async submitAndWaitForApi(): Promise<Response> {
    const [response] = await Promise.all([
      this.page.waitForResponse((r) => r.url() === `${API_URL}/login` && r.request().method() === 'POST'),
      this.submitButton.click(),
    ]);
    return response;
  }

  async login(email: string, password: string): Promise<Response> {
    await this.fill(email, password);
    return this.submitAndWaitForApi();
  }
}
