import { defineConfig, devices } from '@playwright/test';

/**
 * HW04 – Automation Testing – EShop SUT
 * Run by: 23120073
 *
 * Mỗi lượt chạy = 1 feature × 1 trình duyệt, xuất ra 1 thư mục HTML report riêng
 * (xem scripts/run_all.ps1). Thời điểm chạy được tính 1 lần ở process chính và
 * truyền xuống worker qua biến môi trường để report và test dùng chung 1 timestamp.
 */
const STUDENT_ID = process.env.STUDENT_ID ?? '23120073';
process.env.RUN_TS ??= new Date().toISOString();
const RUN_TS = process.env.RUN_TS;
const REPORT_DIR = process.env.REPORT_DIR ?? 'reports/latest';
const JSON_REPORT_FILE = process.env.JSON_REPORT_FILE;

export default defineConfig({
  testDir: './tests',
  // Các test dùng chung DB SQLite của SUT (bộ đếm khóa tài khoản, danh mục...),
  // nên chạy tuần tự để tránh ảnh hưởng chéo.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 7_000 },

  metadata: {
    'Run by': STUDENT_ID,
    'Run at (ISO 8601)': RUN_TS,
    SUT: 'EShop – https://github.com/ttbhanh/eshop-sut',
  },

  reporter: [
    ['list'],
    [
      'html',
      {
        outputFolder: REPORT_DIR,
        open: 'never',
        title: `Run by: ${STUDENT_ID} | ${RUN_TS}`,
      },
    ],
    ...(JSON_REPORT_FILE ? [['json', { outputFile: JSON_REPORT_FILE }] as const] : []),
  ],

  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
  },

  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'msedge', use: { ...devices['Desktop Edge'], channel: 'msedge' } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
});
