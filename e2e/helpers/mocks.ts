import fs from 'node:fs';
import path from 'node:path';
import type { Page, Route } from '@playwright/test';

const FIXTURE = path.join(process.cwd(), 'e2e', 'fixtures', 'portrait.png');
export const FIXTURE_PATH = FIXTURE;
export const MOCK_IMAGE_DATA_URL = `data:image/png;base64,${fs.readFileSync(FIXTURE).toString('base64')}`;

export interface MockState {
  /** 'ok' = bilde, 'fail' = serverfeil, 'rate' = 429 */
  generate: 'ok' | 'fail' | 'rate';
  health: { pinProtected: boolean; pinAuthorized: boolean };
  /** Alle forespørsler til AI-leverandører som ble blokkert (skal være tom i en deterministisk test). */
  blocked: string[];
  generateCalls: number;
}

const json = (route: Route, body: unknown, status = 200, headers?: Record<string, string>) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body), headers });

/**
 * Mocker alle API-kall og blokkerer alt annet eksternt (unntatt skrifttyper).
 * Returnerer en muterbar state slik at tester kan bytte oppførsel underveis.
 */
export async function mockBackend(page: Page): Promise<MockState> {
  const state: MockState = {
    generate: 'ok',
    health: { pinProtected: false, pinAuthorized: true },
    blocked: [],
    generateCalls: 0,
  };

  // Alt eksternt (ikke localhost): tillat kun fonter, avbryt resten (nettleser-fallback til leverandører).
  await page.route(
    (url) => !/^(localhost|127\.0\.0\.1)$/.test(url.hostname) && url.protocol.startsWith('http'),
    (route) => {
      const host = new URL(route.request().url()).hostname;
      // Oversettelse brukes av klienten ved planlegging – svar deterministisk uten nett.
      if (host === 'translate.googleapis.com') {
        const q = new URL(route.request().url()).searchParams.get('q') ?? '';
        return json(route, [[[q, q]]]);
      }
      if (/(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(host)) {
        return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      }
      state.blocked.push(route.request().url());
      return route.abort('blockedbyclient');
    }
  );

  await page.route('**/api/health', (route) =>
    json(route, {
      status: 'ok',
      service: 'ImageCreator Pro Studio',
      pinProtected: state.health.pinProtected,
      pinAuthorized: state.health.pinAuthorized,
      pinValid: state.health.pinAuthorized,
      serverKeysConfigured: {},
      serverKeysVisible: false,
      timestamp: new Date().toISOString(),
    })
  );

  // Planlegging: 500 får klienten til å bruke lokal semantisk tolk (deterministisk, ingen nett).
  await page.route('**/api/agent-graph/plan', (route) =>
    json(route, { error: 'mock: bruker lokal planlegging' }, 500)
  );

  await page.route('**/api/generate', (route) => {
    state.generateCalls += 1;
    if (state.generate === 'rate') {
      return json(
        route,
        { ok: false, errorMessage: 'For mange forespørsler – vent litt og prøv igjen.' },
        429,
        { 'Retry-After': '7' }
      );
    }
    if (state.generate === 'fail') {
      // Ingen nettleser-fallback: klienten skal vise feilbanneret.
      return json(route, {
        ok: false,
        allowBrowserFallback: false,
        attempts: [],
        actualCostNok: 0,
        actualCostOre: 0,
        errorMessage: 'Mock: alle leverandører feilet',
      });
    }
    return json(route, {
      ok: true,
      imageUrl: MOCK_IMAGE_DATA_URL,
      providerUsed: 'Mock Provider',
      paidUsed: false,
      actualCostNok: 0,
      actualCostOre: 0,
      attempts: [{ provider: 'Mock Provider', ok: true, ms: 1 }],
    });
  });

  await page.route('**/api/remove-bg', (route) =>
    json(route, { ok: true, imageUrl: MOCK_IMAGE_DATA_URL, providerUsed: 'Mock' })
  );
  await page.route('**/api/video', (route) =>
    json(route, { ok: false, errorMessage: 'Mock: video ikke tilgjengelig' })
  );
  await page.route('**/api/critic', (route) =>
    json(route, { ok: false, errorMessage: 'Mock: kritiker ikke tilgjengelig' })
  );

  return state;
}
