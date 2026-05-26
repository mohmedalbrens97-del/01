import { defineConfig, devices } from '@playwright/test';

// E2E config for the HR Portal monorepo.
// Boots the Express API (:3000) and Vite client (:5173) if they aren't already
// running, then drives the client through a real browser.
export default defineConfig({
  testDir: './e2e',
  // Seeds the admin + force-change fixture before the suite (see the file).
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'npm run dev:server',
      url: 'http://localhost:3000/api/auth/ok',
      reuseExistingServer: true,
      timeout: 120_000,
      env: { DISABLE_RATE_LIMIT: 'true' },
    },
    {
      command: 'npm run dev:client',
      url: 'http://localhost:5173',
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
