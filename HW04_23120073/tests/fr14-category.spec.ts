import { test, expect, apiLogin, registerUser, uniqueEmail, API_URL } from '../fixtures/base';
import { AdminCategoryPage } from '../pages/AdminCategoryPage';
import data from '../data/fr14_category.json';

/**
 * FR-14 – Quản lý Danh mục (Category CRUD) – frontend-admin
 * Dữ liệu: data/fr14_category.json
 *
 * Mẫu assertion sử dụng:
 *  (1) toHaveCount                     – số dòng trên bảng khớp API / không tăng khi input rỗng
 *  (2) toBeVisible / toHaveText        – danh mục hiển thị đúng tên, biến mất sau khi xóa
 *  (3) expect(response.status())       – mã HTTP khi gọi API bằng token user thường
 *  (4) evaluate(window.__xssFired)     – xác minh payload HTML không thực thi script (SEC-04)
 *  (5) evaluate(getComputedStyle)      – xác minh nút Xóa dùng màu đỏ (FR-21)
 */

test.describe('FR-14 Quản lý Danh mục (Category CRUD)', () => {
  const createdCategoryIds: number[] = [];

  test.afterEach(async ({ request }) => {
    if (createdCategoryIds.length === 0) return;
    const adminToken = await apiLogin(request, data.admin.email, data.admin.password);
    while (createdCategoryIds.length > 0) {
      const id = createdCategoryIds.pop()!;
      await request
        .delete(`${API_URL}/categories/${id}`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        })
        .catch(() => null);
    }
  });

  // ---------- Các kịch bản Thêm danh mục (TC-FR14-01..04, 06, 08, 09) ----------
  for (const tc of data.createCases) {
    test(`${tc.id} ${tc.title}`, { tag: [`@${tc.type}`, '@FR-14'] }, async ({ page, browserName }) => {
      test.info().annotations.push({ type: 'Partition', description: tc.partition });
      const runTag = `${browserName}-${Date.now().toString().slice(-5)}`;
      const name = tc.nameTemplate.replace('{{run}}', runTag);

      const adminPage = new AdminCategoryPage(page);
      await adminPage.gotoAndLogin(data.admin.email, data.admin.password);
      await adminPage.openCategoriesTab();

      const countBefore = await adminPage.tableRows.count();
      const postResult = await adminPage.addCategory(name);
      if (postResult?.id) createdCategoryIds.push(postResult.id);

      if (tc.expectedCreated) {
        expect(postResult?.status, 'API POST /categories phải trả 200').toBe(200);
        expect(postResult?.id, 'API phải trả về id danh mục vừa tạo').toBeDefined();
        await expect(adminPage.tableRows).toHaveCount(countBefore + 1);
        const createdRowNameCell = adminPage.rowById(postResult!.id!).locator('td').nth(1);
        await expect(createdRowNameCell).toHaveText(name);

        if (tc.checkXss) {
          const xssFired = await page.evaluate(() => Boolean((window as unknown as Record<string, unknown>).__xssFired));
          expect(xssFired, 'Payload HTML/XSS không được phép thực thi script (SEC-04)').toBe(false);
        }

        if (tc.verifyReload) {
          await page.reload();
          await adminPage.openCategoriesTab();
          await expect(adminPage.rowById(postResult!.id!).locator('td').nth(1)).toHaveText(name);
        }
      } else {
        // Tên rỗng hoặc chỉ khoảng trắng phải bị từ chối, bảng không thêm dòng mới
        expect(
          postResult === null || postResult.status >= 400,
          `Tên danh mục "${name}" phải bị từ chối (FR-14), nhưng API trả về status ${postResult?.status}`,
        ).toBe(true);
        await expect(adminPage.tableRows).toHaveCount(countBefore);
      }
    });
  }

  // ---------- Xem danh sách khớp API (TC-FR14-05) ----------
  test(`${data.listCheck.id} ${data.listCheck.title}`, { tag: ['@positive', '@FR-14'] }, async ({ page, request }) => {
    test.info().annotations.push({ type: 'Partition', description: data.listCheck.partition });
    const apiRes = await request.get(`${API_URL}/categories`);
    expect(apiRes.ok()).toBeTruthy();
    const apiCategories = (await apiRes.json()) as Array<{ id: number; name: string }>;

    const adminPage = new AdminCategoryPage(page);
    await adminPage.gotoAndLogin(data.admin.email, data.admin.password);
    await adminPage.openCategoriesTab();

    await expect(adminPage.tableRows).toHaveCount(apiCategories.length);
  });

  // ---------- Xóa danh mục (TC-FR14-07) ----------
  test(`${data.deleteCheck.id} ${data.deleteCheck.title}`, { tag: ['@positive', '@FR-14'] }, async ({
    page,
    request,
    browserName,
  }) => {
    const tc = data.deleteCheck;
    test.info().annotations.push({ type: 'Partition', description: tc.partition });
    const name = tc.nameTemplate.replace('{{run}}', `${browserName}-${Date.now().toString().slice(-5)}`);

    const adminPage = new AdminCategoryPage(page);
    await adminPage.gotoAndLogin(data.admin.email, data.admin.password);
    await adminPage.openCategoriesTab();

    const created = await adminPage.addCategory(name);
    expect(created?.id).toBeDefined();
    const targetRow = adminPage.rowByName(name).first();
    await expect(targetRow).toBeVisible();

    await adminPage.deleteCategoryByRow(targetRow);
    await expect(adminPage.rowByName(name)).toHaveCount(0);

    const apiRes = await request.get(`${API_URL}/categories`);
    const list = (await apiRes.json()) as Array<{ id: number }>;
    expect(list.some((c) => c.id === created!.id), 'Danh mục đã xóa không còn trong API').toBe(false);
  });

  // ---------- Phân quyền API danh mục với token user thường (TC-FR14-10..11) ----------
  for (const tc of data.apiAccessChecks) {
    test(`${tc.id} ${tc.title}`, { tag: [`@${tc.type}`, '@FR-14'] }, async ({ request, browserName }) => {
      test.info().annotations.push({ type: 'Partition', description: tc.partition });
      const user = await registerUser(request, uniqueEmail(tc.id.toLowerCase(), browserName), data.user.password);
      const userToken = await apiLogin(request, user.email, user.password);

      if (tc.method === 'POST') {
        const res = await request.post(`${API_URL}/categories`, {
          headers: { Authorization: `Bearer ${userToken}` },
          data: { name: `${tc.categoryName} ${Date.now()}` },
        });
        if (res.ok()) {
          const body = await res.json().catch(() => ({}));
          if (body.id) createdCategoryIds.push(body.id);
        }
        expect([401, 403], `User thường không được POST /api/categories (FR-12, SEC-03), nhận ${res.status()}`).toContain(
          res.status(),
        );
      } else {
        // Tạo trước 1 danh mục tạm bằng admin để không ảnh hưởng dữ liệu gốc nếu SUT có bug cho user xóa
        const adminToken = await apiLogin(request, data.admin.email, data.admin.password);
        const seedRes = await request.post(`${API_URL}/categories`, {
          headers: { Authorization: `Bearer ${adminToken}` },
          data: { name: `${tc.categoryName} ${Date.now()}` },
        });
        const { id } = await seedRes.json();
        createdCategoryIds.push(id);

        const delRes = await request.delete(`${API_URL}/categories/${id}`, {
          headers: { Authorization: `Bearer ${userToken}` },
        });
        expect(
          [401, 403],
          `User thường không được DELETE /api/categories/:id (FR-12, SEC-03), nhận ${delRes.status()}`,
        ).toContain(delRes.status());
      }
    });
  }

  // ---------- Kiểm tra GUI (TC-FR14-12..13) ----------
  for (const tc of data.guiChecks) {
    test(`${tc.id} ${tc.title}`, { tag: ['@gui', '@FR-14'] }, async ({ page }) => {
      test.info().annotations.push({ type: 'Căn cứ', description: tc.source });
      const adminPage = new AdminCategoryPage(page);
      await adminPage.gotoAndLogin(data.admin.email, data.admin.password);
      await adminPage.openCategoriesTab();

      if (tc.check === 'requiredAsterisk') {
        const label = adminPage.categoryForm.locator('label');
        await expect(label, 'Trường bắt buộc phải có nhãn kèm ký hiệu * (FR-22)').toHaveCount(1);
        await expect(label).toContainText('*');
      } else if (tc.check === 'deleteButtonRed') {
        const firstDeleteBtn = adminPage.tableRows.first().getByRole('button', { name: 'Xóa' });
        const bg = await firstDeleteBtn.evaluate((el) => getComputedStyle(el).backgroundColor);
        const match = bg.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
        expect(match, `Không đọc được màu nền: ${bg}`).not.toBeNull();
        const [, r, g, b] = match!.map(Number);
        expect(r > g && r > b, `Nút Xóa phải dùng màu đỏ (FR-21), thực tế: ${bg}`).toBe(true);
      }
    });
  }
});
