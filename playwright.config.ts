import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI,
  // Dois cadastros no mesmo instante e no mesmo IP recebem o mesmo token da demo. Um worker evita a mistura de contas.
  workers: 1,
  retries: 1,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'https://demo.realworld.show',
    locale: 'en-US',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'api', testDir: './tests/api' },
    { name: 'ui', testDir: './tests/ui', use: { ...devices['Desktop Chrome'] } },
    { name: 'security', testDir: './tests/security', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', testDir: './tests/mobile', use: { ...devices['Pixel 7'] } },
  ],
});
