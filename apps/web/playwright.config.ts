import { defineConfig, devices } from '@playwright/test';

const chromiumExecutable = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ?? undefined;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false, // serial — tests share auth state
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [['html', { outputFolder: 'playwright-report', open: 'never' }], ['list']],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(chromiumExecutable ? { launchOptions: { executablePath: chromiumExecutable } } : {}),
      },
    },
    {
      name: 'mobile',
      use: {
        ...devices['iPhone 14'],
        ...(chromiumExecutable
          ? { browserName: 'chromium' as const, launchOptions: { executablePath: chromiumExecutable } }
          : {}),
      },
    },
    // Classrooms mostly use iPads. Only the specs where touch and tablet
    // width matter, to keep the full run's length in check.
    {
      name: 'tablet',
      testMatch: /(02-navigation|09-accessibility|10-question-types|12-session-focus|13-class-login)\.spec\.ts/,
      use: {
        ...devices['iPad (gen 7)'],
        ...(chromiumExecutable
          ? { browserName: 'chromium' as const, launchOptions: { executablePath: chromiumExecutable } }
          : {}),
      },
    },
  ],
});
