import type { Page } from '@playwright/test';
import { expect, goToView, isMobile, openApp, test } from './helpers/app';
import { expectNoA11yViolations } from './helpers/a11y';
import { FIXTURE_PATH } from './helpers/mocks';

/** Kort pause så animasjoner (fadeIn) er ferdige før kontrastmåling. */
const settle = (page: Page) => page.waitForTimeout(450);
const scan = async (page: Page) => {
  await settle(page);
  await expectNoA11yViolations(page);
};

const generate = async (page: Page) => {
  await page
    .getByPlaceholder(/Beskriv bildet du vil skape/)
    .fill('Rød hytte ved fjorden i blåtime');
  await page.getByRole('button', { name: 'Generer bilde' }).click();
};

test.describe('Tilgjengelighet (axe, WCAG 2 A/AA) – Skaperstudio', () => {
  test('startside', async ({ page }) => {
    await openApp(page);
    await scan(page);
  });

  test('avanserte valg åpne', async ({ page }) => {
    await openApp(page);
    await openControls(page);
    await page.getByRole('button', { name: 'Avanserte bildevalg' }).click();
    await scan(page);
  });

  test('idéhjelp og oppskrifter åpne', async ({ page }) => {
    await openApp(page);
    await page.getByRole('button', { name: 'Idéhjelp & Forslag' }).click();
    await scan(page);
    await page
      .getByRole('tab', { name: '3 forbedrede forslag' })
      .or(page.getByRole('button', { name: '3 forbedrede forslag' }))
      .first()
      .click();
    await scan(page);
    await page.getByRole('button', { name: 'Oppskrifter' }).click();
    await scan(page);
  });

  test('feilbanner', async ({ page, mocks }) => {
    mocks.generate = 'fail';
    await openApp(page);
    await generate(page);
    await expect(page.getByRole('alert').filter({ hasText: 'Generering feilet' })).toBeVisible();
    await scan(page);
  });

  test('etter generering, med Mer-meny', async ({ page }) => {
    await openApp(page);
    await generate(page);
    await expect(page.getByRole('button', { name: 'Generer bilde' })).toBeEnabled({
      timeout: 20000,
    });
    await scan(page);
    await page.getByRole('button', { name: 'Mer', exact: true }).click();
    await scan(page);
  });
});

/** På mobil er kontrollene samlet bak en «Innstillinger»-knapp. */
async function openControls(page: Page) {
  const toggle = page.getByRole('button', { name: /^Bildeinnstillinger/ });
  if (isMobile(page) && (await toggle.count())) {
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  }
}

test.describe('Tilgjengelighet – Galleri', () => {
  test('eksempler, favoritter og tomt søk', async ({ page }) => {
    await openApp(page);
    await goToView(page, 'Galleri');
    await expect(page.getByText(/Studio-galleri/)).toBeVisible();
    await scan(page);
    await page.getByRole('button', { name: /Favoritter/ }).click();
    await scan(page);
    await page.getByRole('button', { name: /^Alle \(/ }).click();
    await page.getByLabel('Søk i galleriet').fill('zzzz-ingen-treff');
    await expect(page.getByText('Ingen bilder matchet filteret ditt.')).toBeVisible();
    await scan(page);
  });

  test('med eget bilde', async ({ page }) => {
    await openApp(page);
    await generate(page);
    await expect(page.getByRole('button', { name: 'Generer bilde' })).toBeEnabled({
      timeout: 20000,
    });
    await goToView(page, 'Galleri');
    await expect(page.getByText(/Studio-galleri/)).toBeVisible();
    await scan(page);
  });
});

test.describe('Tilgjengelighet – Innstillinger & Nøkler', () => {
  test('standard, økt-modus og passfrase-blokk', async ({ page }) => {
    await openApp(page);
    await goToView(page, 'Innstillinger & Nøkler');
    await expect(page.getByText(/Lagres kun lokalt/).first()).toBeVisible();
    await scan(page);
    await page.getByRole('button', { name: /Beskytt den lagrede kopien med passfrase/ }).click();
    await scan(page);
    await page.getByRole('button', { name: 'Avbryt' }).click();
    await page.getByRole('radio', { name: /Bare denne økten/ }).check();
    await scan(page);
  });

  test('PIN-beskyttet server', async ({ page, mocks }) => {
    mocks.health = { pinProtected: true, pinAuthorized: false };
    await openApp(page);
    await goToView(page, 'Innstillinger & Nøkler');
    await expect(page.getByText('Server krever PIN for betalte nøkler')).toBeVisible();
    await scan(page);
  });

  test('låst nøkkelhvelv med opplåsingsbanner', async ({ page }) => {
    await openApp(page);
    await goToView(page, 'Innstillinger & Nøkler');
    await page.getByLabel(/Hugging Face Token/).fill('hf_a11y');
    await page.getByRole('button', { name: 'Lagre motor-innstillinger' }).click();
    await page.getByRole('button', { name: /Beskytt den lagrede kopien med passfrase/ }).click();
    await page.getByLabel(/Ny passfrase/).fill('en lang passfrase');
    await page.getByLabel('Gjenta passfrasen').fill('en lang passfrase');
    await page.getByRole('button', { name: 'Slå på passfrase' }).click();
    await expect(page.getByText('Kryptert med passfrase').first()).toBeVisible();
    await page.reload();
    const unlock = page.getByRole('region', { name: 'Lås opp lagrede nøkler' });
    await expect(unlock).toBeVisible();
    await scan(page);
    await unlock.getByLabel('Passfrase').fill('feil passfrase');
    await unlock.getByRole('button', { name: 'Lås opp' }).click();
    await expect(unlock.getByRole('alert')).toBeVisible();
    await scan(page);
  });
});

test.describe('Tilgjengelighet – mobilmeny og feilgrense', () => {
  test('«Mer»-arket', async ({ page }) => {
    test.skip(!isMobile(page), 'Kun mobil');
    await openApp(page);
    await page
      .getByRole('navigation', { name: 'Hovednavigasjon (mobil)' })
      .getByRole('button', { name: 'Mer' })
      .click();
    await expect(page.getByRole('dialog', { name: 'Flere sider' })).toBeVisible();
    await scan(page);
  });

  test('ErrorBoundary-fallback', async ({ page }) => {
    // Blokkerer kodebiten til en lat visning så den feiler ved lasting og fanges av ErrorBoundary.
    await page.route(/GalleryView/, (route) => route.abort());
    await openApp(page);
    await goToView(page, 'Galleri');
    await expect(page.getByText('Noe gikk galt')).toBeVisible();
    await scan(page);
  });
});

// ---- Øvrige visninger (eies av andre) ----
test.describe('Tilgjengelighet – øvrige visninger', () => {
  test('Promptbibliotek', async ({ page }) => {
    await openApp(page);
    await goToView(page, 'Promptbibliotek');
    await expect(page.getByText('305 / 305')).toBeVisible();
    await scan(page);
  });

  test('Interiør', async ({ page }) => {
    await openApp(page);
    await goToView(page, 'Interiør');
    await expect(page.getByText(/Se nye muligheter i rommet ditt/)).toBeVisible();
    await scan(page);
  });

  test('LinkedIn Studio tom og etter opplasting', async ({ page }) => {
    await openApp(page);
    await goToView(page, 'LinkedIn Studio');
    await expect(page.getByText('Last opp et bilde av deg selv for å starte')).toBeVisible();
    await scan(page);
    await page.getByLabel('Last opp portrettfoto').setInputFiles(FIXTURE_PATH);
    await expect(page.getByText('Original (Urørt referanse)')).toBeVisible();
    await scan(page);
  });

  test('Mørkerom i tre faner', async ({ page }) => {
    await openApp(page);
    await goToView(page, 'Mørkerom & Pensel');
    await expect(page.getByRole('button', { name: /Last ned Master/ })).toBeVisible();
    await scan(page);
    await page.getByRole('button', { name: 'Pensel-Redigering' }).click();
    await scan(page);
    await page.getByRole('button', { name: 'Fjern Bakgrunn' }).click();
    await scan(page);
  });

  test('Video', async ({ page }) => {
    await openApp(page);
    await goToView(page, 'Video');
    await expect(page.getByText(/Startbilde \(Start-Frame\)/).first()).toBeVisible();
    await scan(page);
  });

  test('Guide: brukerveiledning, modeller og agentgraf', async ({ page }) => {
    await openApp(page);
    await goToView(page, 'Guide');
    await expect(page.getByText(/Alt du kan skape/).first()).toBeVisible();
    await scan(page);
    await page.getByRole('button', { name: /AI-Modeller & Tips/ }).click();
    await scan(page);
    await page.getByRole('button', { name: /AI-Agentene under panseret/ }).click();
    await scan(page);
  });
});
