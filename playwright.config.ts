import { defineConfig, devices } from '@playwright/test';
import { ACCOUNT_URL } from './e2e/konto';

const PORT = 4173;
const LOGIN_PORT = 4174;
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
  projects: [
    { name: 'mobil', testIgnore: 'innlogging.spec.ts', use: { ...iPhone, browserName: 'chromium' } },
    {
      name: 'innlogging',
      testMatch: 'innlogging.spec.ts',
      use: { ...iPhone, browserName: 'chromium', baseURL: `http://localhost:${LOGIN_PORT}` },
    },
  ],
  webServer: [
    {
      command: 'npm start',
      // Alle testene kommer fra samme adresse, så grensen per adresse heves her.
      env: { PORT: String(PORT), RATE_LIMIT_POST_PER_MIN: '100000' },
      url: `http://localhost:${PORT}/api/health`,
      reuseExistingServer: !process.env.CI,
    },
    {
      // Innlogging slås på når appen bygges, så disse testene trenger sitt eget bygg.
      command: `npx vite build --outDir dist-innlogging && npx vite preview --outDir dist-innlogging --port ${LOGIN_PORT} --strictPort`,
      env: { VITE_SUPABASE_URL: ACCOUNT_URL, VITE_SUPABASE_PUBLISHABLE_KEY: 'test' },
      url: `http://localhost:${LOGIN_PORT}`,
      reuseExistingServer: false,
    },
  ],
});
