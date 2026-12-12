import { Page, Locator } from '@playwright/test';
import { ADMIN_URL, API_URL } from '../fixtures/base';

/**
 * Page Object – Web Admin (frontend-admin :5174), tab Quản lý Danh mục.
 */
export class AdminCategoryPage {
  readonly page: Page;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly categoriesTab: Locator;
  readonly categoryForm: Locator;
  readonly categoryNameInput: Locator;
  readonly addButton: Locator;
  readonly tableRows: Locator;

  constructor(page: Page) {
    this.page = page;
    this.emailInput = page.getByPlaceholder('Email');
    this.passwordInput = page.getByPlaceholder('Password');
    this.loginButton = page.getByRole('button', { name: /Login/i });
    this.categoriesTab = page.locator('ul li', { hasText: /^Danh mục$/ });
    this.categoryForm = page.locator('form').filter({ has: page.getByPlaceholder('Tên danh mục mới') });
    this.categoryNameInput = page.getByPlaceholder('Tên danh mục mới');
    this.addButton = this.categoryForm.getByRole('button', { name: /Thêm mới/i });
    this.tableRows = page.locator('table tbody tr');
  }

  async gotoAndLogin(email: string, password: string) {
    await this.page.goto(ADMIN_URL);
    if (await this.emailInput.isVisible()) {
      await this.emailInput.fill(email);
      await this.passwordInput.fill(password);
      await Promise.all([
        this.page.waitForResponse((r) => r.url() === `${API_URL}/login` && r.request().method() === 'POST'),
        this.loginButton.click(),
      ]);
    }
    await this.categoriesTab.waitFor({ state: 'visible' });
  }

  async openCategoriesTab() {
    await this.categoriesTab.click();
    await this.categoryNameInput.waitFor({ state: 'visible' });
    // Chờ fetchData() tải xong danh sách danh mục ban đầu (tránh race condition trên Firefox)
    await this.tableRows.first().waitFor({ state: 'visible', timeout: 10_000 });
  }

  rowByName(name: string): Locator {
    return this.tableRows.filter({
      has: this.page.locator('td').nth(1).getByText(name, { exact: true }),
    });
  }

  rowById(id: number): Locator {
    return this.tableRows.filter({
      has: this.page.locator('td').first().getByText(`#${id}`, { exact: true }),
    });
  }

  /** Thêm danh mục qua form UI và trả về id vừa tạo (nếu API trả về). */
  async addCategory(name: string): Promise<{ status: number; id?: number } | null> {
    await this.categoryNameInput.fill(name);
    const responsePromise = this.page
      .waitForResponse((r) => r.url() === `${API_URL}/categories` && r.request().method() === 'POST', {
        timeout: 3000,
      })
      .catch(() => null);
    await this.addButton.click();
    const res = await responsePromise;
    if (!res) return null;
    const body = await res.json().catch(() => ({}));
    // Chờ fetchData tải lại danh sách sau khi POST thành công
    if (res.ok()) {
      await this.page
        .waitForResponse((r) => r.url() === `${API_URL}/categories` && r.request().method() === 'GET', {
          timeout: 3000,
        })
        .catch(() => null);
    }
    return { status: res.status(), id: body.id };
  }

  async deleteCategoryByRow(row: Locator) {
    await Promise.all([
      this.page.waitForResponse((r) => r.url().includes(`${API_URL}/categories/`) && r.request().method() === 'DELETE'),
      row.getByRole('button', { name: 'Xóa' }).click(),
    ]);
    await this.page
      .waitForResponse((r) => r.url() === `${API_URL}/categories` && r.request().method() === 'GET', {
        timeout: 3000,
      })
      .catch(() => null);
  }
}
