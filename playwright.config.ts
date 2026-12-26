import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const { defaultBrowserType: _webkit, ...iPhone } = devices['iPhone 13'];

/** Kjør `npm run build` først. Testene bruker den ferdigbygde appen, slik den legges ut. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'nb-NO',
    // Playwright kan ikke styre forespørsler som går gjennom sw.js.
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'mobil', use: { ...iPhone, browserName: 'chromium' } }],
  webServer: {
    command: 'npm start',
    env: { PORT: String(PORT) },
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
  },
});
