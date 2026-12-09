import type { Page } from '@playwright/test';
import { expect, goToView, isMobile, openApp, test } from './helpers/app';

const VIEWS = [
  'Skaperstudio',
  'Promptbibliotek',
  'Interiør',
  'LinkedIn Studio',
  'Mørkerom & Pensel',
  'Video',
  'Galleri',
  'Guide',
  'Innstillinger & Nøkler',
];

const overflow = (page: Page) =>
  page.evaluate(() => {
    const el = document.documentElement;
    return { scroll: el.scrollWidth, client: el.clientWidth, body: document.body.scrollWidth };
  });

test.describe('Responsivt – ingen horisontal sideoverflyt', () => {
  test('alle visninger ved prosjektets bredde', async ({ page }) => {
    await openApp(page);
    for (const label of VIEWS) {
      await goToView(page, label);
      await page.waitForTimeout(400);
      const o = await overflow(page);
      expect
        .soft(o.scroll, `${label}: scrollWidth ${o.scroll} > clientWidth ${o.client}`)
        .toBeLessThanOrEqual(o.client);
    }
  });

  test('studio, galleri og innstillinger ved 1024 og 768', async ({ page }) => {
    test.skip(isMobile(page), 'Kun desktop-prosjektet');
    await openApp(page);
    for (const label of ['Skaperstudio', 'Galleri', 'Innstillinger & Nøkler']) {
      await goToView(page, label);
      for (const width of [1024, 768]) {
        await page.setViewportSize({ width, height: 900 });
        await page.waitForTimeout(250);
        const o = await overflow(page);
        expect
          .soft(o.scroll, `${label} @${width}: ${o.scroll} > ${o.client}`)
          .toBeLessThanOrEqual(o.client);
      }
      await page.setViewportSize({ width: 1440, height: 900 });
    }
  });
});

test.describe('Responsivt – Skaperstudio', () => {
  test('sjanger- og formatknapper er ikke klippet ved 1440', async ({ page }) => {
    test.skip(isMobile(page), 'Kun desktop-prosjektet');
    await openApp(page);
    const buttons = page.locator('aside[aria-label="Bildeinnstillinger"] button[aria-pressed]');
    const n = await buttons.count();
    expect(n).toBeGreaterThanOrEqual(15);
    for (let i = 0; i < n; i++) {
      const clipped = await buttons
        .nth(i)
        .evaluate((el) =>
          Array.from(el.querySelectorAll('span,div')).some((c) => c.scrollWidth > c.clientWidth + 1)
        );
      expect(clipped, `knapp ${i}: ${await buttons.nth(i).innerText()}`).toBe(false);
    }
  });

  test('mobil: tekstfelt og Generer-knapp er synlige uten å bla forbi kontrollene', async ({
    page,
  }) => {
    test.skip(!isMobile(page), 'Kun mobil');
    await openApp(page);
    const viewport = page.viewportSize()!;
    const generate = page.getByRole('button', { name: 'Generer bilde' });
    const prompt = page.getByPlaceholder(/Beskriv bildet du vil skape/);
    for (const el of [generate, prompt]) {
      const box = await el.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);
    }
    const toggle = page.getByRole('button', { name: /^Bildeinnstillinger/ });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(
      page.getByRole('button', { name: 'Fotorealisme', exact: false }).first()
    ).toBeVisible();
  });

  test('mobil: primære knapper er minst 44 px', async ({ page }) => {
    test.skip(!isMobile(page), 'Kun mobil');
    await openApp(page);
    const targets = [
      page.getByRole('button', { name: 'Generer bilde' }),
      page.getByRole('button', { name: /^Idéhjelp/ }),
      page.getByRole('button', { name: 'Oppskrifter' }),
      page.getByRole('button', { name: 'Last ned' }),
      page.getByRole('button', { name: 'Rediger bildet' }),
      page.getByRole('button', { name: /^Bildeinnstillinger/ }),
      page.getByRole('combobox', { name: 'Velg bildekvalitet' }),
      page.getByRole('navigation', { name: 'Hovednavigasjon (mobil)' }).getByRole('button').first(),
      page
        .getByRole('navigation', { name: 'Hovednavigasjon (mobil)' })
        .getByRole('button', { name: 'Mer' }),
    ];
    for (const t of targets) {
      await t.scrollIntoViewIfNeeded();
      const box = await t.boundingBox();
      expect(box, String(t)).not.toBeNull();
      expect.soft(box!.height, `${t}`).toBeGreaterThanOrEqual(44);
    }
  });
});
