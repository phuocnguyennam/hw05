import { test as base, expect, APIRequestContext } from '@playwright/test';

export const API_URL = 'http://localhost:3000/api';
export const ADMIN_URL = 'http://localhost:5174';
export const STUDENT_ID = process.env.STUDENT_ID ?? '23120073';

export type TestUser = { name: string; email: string; password: string };

/**
 * Sinh email duy nhất cho mỗi test + trình duyệt, để các lượt chạy trên
 * Chrome / Edge / Firefox không dùng chung tài khoản (bộ đếm khóa của FR-02
 * lưu trong DB nên nếu dùng chung sẽ khóa chéo nhau).
 */
export function uniqueEmail(prefix: string, browserName: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}.${browserName}.${Date.now()}${rand}@hw04.test`;
}

/** Tạo tài khoản qua API làm điều kiện tiên quyết (không phải đối tượng kiểm thử). */
export async function registerUser(
  request: APIRequestContext,
  email: string,
  password: string,
  name = 'HW04 Tester',
): Promise<TestUser> {
  const res = await request.post(`${API_URL}/register`, { data: { name, email, password } });
  expect(res.ok(), `Không tạo được user điều kiện tiên quyết: ${await res.text()}`).toBeTruthy();
  return { name, email, password };
}

export async function apiLogin(request: APIRequestContext, email: string, password: string): Promise<string> {
  const res = await request.post(`${API_URL}/login`, { data: { email, password } });
  expect(res.ok(), `Đăng nhập API thất bại cho ${email}`).toBeTruthy();
  return (await res.json()).token as string;
}

/**
 * Fixture tự động: gắn "Run by: <MSSV>" + ISO timestamp vào từng test để
 * hiển thị trong HTML report (ngoài metadata/tiêu đề của report).
 */
export const test = base.extend<{ runBy: void }>({
  runBy: [
    async ({}, use, testInfo) => {
      testInfo.annotations.push({
        type: 'Run by',
        description: `${STUDENT_ID} | ${process.env.RUN_TS ?? new Date().toISOString()}`,
      });
      await use();
    },
    { auto: true },
  ],
});

export { expect };
