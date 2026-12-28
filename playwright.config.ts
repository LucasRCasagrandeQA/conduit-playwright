import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI,
  // Cadastros no mesmo segundo recebem o mesmo token da demo (defeito D21). Um worker evita misturar as contas da suíte.
  workers: 1,
  // Outro visitante pode se cadastrar no mesmo segundo e tomar a sessão do teste. É raro, e a nova tentativa usa outra conta.
  retries: 2,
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
    { name: 'firefox', testDir: './tests/browsers', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', testDir: './tests/browsers', use: { ...devices['Desktop Safari'] } },
  ],
});
