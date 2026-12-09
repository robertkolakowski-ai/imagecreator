import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT || 4400);
const isCI = Boolean(process.env.CI);
// Lokalt kan en forhåndsinstallert Chromium peke via PW_CHROMIUM_PATH (ubrukt i CI).
const executablePath = process.env.PW_CHROMIUM_PATH || undefined;

const chromium = {
  ...devices['Desktop Chrome'],
  launchOptions: { executablePath, args: ['--no-sandbox'] },
};

export default defineConfig({
  testDir: 'e2e',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'off',
    locale: 'nb-NO',
    acceptDownloads: true,
  },
  webServer: {
    command: 'npm run dev',
    env: { PORT: String(PORT), NODE_ENV: 'development' },
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !isCI,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'desktop',
      use: { ...chromium, viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile',
      use: {
        ...chromium,
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      },
    },
  ],
});
