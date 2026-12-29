import { test as base, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { executeStudioGraph } from '../agents/studio-graph/executeStudioGraph';

const jpeg = (name: string) => readFileSync(new URL(`../public/showcase/${name}`, import.meta.url));

export const PHOTO = { name: 'hytte.jpg', mimeType: 'image/jpeg', buffer: jpeg('nordic-architecture.jpg') };

/** Bildet den etterlignede bildetjenesten svarer med. */
export const GENERATED_URL = `data:image/jpeg;base64,${jpeg('stylized-3d-fox.jpg').toString('base64')}`;

export interface GenerateBody {
  masterPrompt: string;
  referenceImageDataUrl: string | null;
}

/** Etterligner bildetjenesten. `requests` fylles med det appen ber om. */
export class ImageService {
  requests: GenerateBody[] = [];
  /** Settes for at tjenesten skal svare med denne feilen. */
  error: string | null = null;
  /** Settes for at tjenesten aldri skal svare. */
  hang = false;
  /** Prisen på hvert bilde, i øre. */
  costOre = 0;
  /** Det sjekken av ferdige bilder svarer. */
  checkReply: object = { ok: false };
  checks: Array<{ prompt: string; imageDataUrl: string; originalDataUrl?: string }> = [];

  async install(page: Page) {
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      // Ingenting skal ut på nettet mens testene går.
      return url.hostname === 'localhost' ? route.fallback() : route.abort();
    });
    await page.route('**/api/agent-graph/plan', (route) =>
      route.fulfill({ json: executeStudioGraph(route.request().postDataJSON()) })
    );
    await page.route('**/api/check', (route) => {
      this.checks.push(route.request().postDataJSON());
      return route.fulfill({ json: this.checkReply });
    });
    await page.route('**/api/generate', (route) => {
      this.requests.push(route.request().postDataJSON());
      if (this.hang) return;
      return route.fulfill({
        json: this.error
          ? { ok: false, allowBrowserFallback: false, attempts: [], errorMessage: this.error }
          : { ok: true, imageUrl: GENERATED_URL, providerUsed: 'Test', paidUsed: this.costOre > 0, attempts: [], actualCostNok: this.costOre / 100, actualCostOre: this.costOre },
      });
    });
  }
}

export const test = base.extend<{ imageService: ImageService }>({
  imageService: [
    async ({ page }, use) => {
      const crashes: string[] = [];
      page.on('pageerror', (error) => crashes.push(error.message));
      const service = new ImageService();
      await service.install(page);
      await page.goto('/');
      await use(service);
      expect(crashes, 'JavaScript-feil på siden').toEqual([]);
    },
    { auto: true },
  ],
});

export const menu = (page: Page, name: 'Lag' | 'Bilder' | 'Meg') =>
  page.getByRole('navigation', { name: 'Hovedmeny' }).getByRole('button', { name });

/** Lager et bilde fra startsiden og venter til det er ferdig. */
export async function createImage(page: Page, prompt: string) {
  await page.getByRole('button', { name: /^Lag et nytt bilde/ }).click();
  await page.getByRole('textbox', { name: 'Hva vil du lage?' }).fill(prompt);
  await page.getByRole('button', { name: 'Lag bilde', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Bildet ditt' })).toBeVisible();
}

export async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, 'Siden er bredere enn skjermen').toBeLessThanOrEqual(0);
}

export { expect };
