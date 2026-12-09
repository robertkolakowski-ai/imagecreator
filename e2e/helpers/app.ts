import { expect, test as base, type Page } from '@playwright/test';
import { mockBackend, type MockState } from './mocks';

export const test = base.extend<{ mocks: MockState; errors: string[] }>({
  // auto: true – ellers installeres mockene bare når en test eksplisitt ber om `mocks`, og
  // andre tester treffer den ekte serveren og dens leverandører (treg og ikke-deterministisk).
  mocks: [
    async ({ page }, use) => {
      await use(await mockBackend(page));
    },
    { auto: true },
  ],
  errors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const text = m.text();
      // Nettverksfeil fra bevisst blokkerte eksterne kall er forventet.
      if (/Failed to load resource|net::ERR_/.test(text)) return;
      errors.push(`console.error: ${text}`);
    });
    await use(errors);
  },
});
export { expect };

export const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1440) < 768;

/** Åpner appen og venter til hovednavigasjonen er synlig. */
export async function openApp(page: Page) {
  await page.goto('/');
  await expect(
    isMobile(page)
      ? page.getByRole('navigation', { name: 'Hovednavigasjon (mobil)' })
      : page.getByRole('navigation', { name: 'Hovedmeny' })
  ).toBeVisible();
}

const MORE_VIEWS = [
  'LinkedIn Studio',
  'Mørkerom & Pensel',
  'Video',
  'Guide',
  'Innstillinger & Nøkler',
];
const MOBILE_SHORT: Record<string, string> = {
  Skaperstudio: 'Studio',
  Promptbibliotek: 'Prompts',
  Interiør: 'Interiør',
  Galleri: 'Galleri',
};

/** Navigerer til en visning uavhengig av skjermstørrelse. */
export async function goToView(page: Page, label: string) {
  if (!isMobile(page)) {
    if (label === 'Guide' || label.startsWith('Innstillinger')) {
      const name = label === 'Guide' ? /^Guide/ : /^Innstillinger/;
      return page.locator('header').getByRole('button', { name }).first().click();
    }
    const nav = page.getByRole('navigation', { name: 'Hovedmeny' });
    return nav.getByRole('button', { name: new RegExp(`^${label}`) }).click();
  }
  const bottom = page.getByRole('navigation', { name: 'Hovednavigasjon (mobil)' });
  if (MORE_VIEWS.includes(label)) {
    await bottom.getByRole('button', { name: 'Mer' }).click();
    const sheet = page.getByRole('dialog', { name: 'Flere sider' });
    await sheet.getByRole('button', { name: label, exact: true }).click();
    await expect(sheet).toBeHidden();
  } else {
    await bottom
      .getByRole('button', { name: new RegExp(`^${MOBILE_SHORT[label] ?? label}`) })
      .click();
  }
}
