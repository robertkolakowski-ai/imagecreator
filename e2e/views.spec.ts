import { FIXTURE_PATH } from './helpers/mocks';
import { expect, goToView, isMobile, openApp, test } from './helpers/app';

test.describe('Promptbibliotek', () => {
  test('viser 305 prompter, søk filtrerer og «Bruk i Studio» fyller promptfeltet', async ({ page }) => {
    await openApp(page);
    await goToView(page, 'Promptbibliotek');
    await expect(page.getByText('305 / 305')).toBeVisible();

    await page.getByLabel('Søk i promptbiblioteket').fill('portrett');
    const counter = page.getByText(/^\d+ \/ 305$/);
    await expect(counter).not.toHaveText('305 / 305');
    const n = Number((await counter.innerText()).split('/')[0]);
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(305);

    const card = page.locator('article').first();
    await card.getByRole('button', { name: 'Bruk i Studio' }).click();
    const prompt = page.getByPlaceholder(/Beskriv bildet du vil skape/);
    await expect(prompt).toBeVisible();
    await expect(prompt).not.toHaveValue('');
  });
});

test.describe('Mørkerom', () => {
  test('starter på «Original Master», og eksport utløser nedlasting', async ({ page }) => {
    await openApp(page);
    await goToView(page, 'Mørkerom & Pensel');
    await expect(page.getByRole('button', { name: /Original Master/ })).toHaveAttribute('aria-pressed', 'true');

    const slider = page.getByRole('slider', { name: 'Eksponering' });
    await slider.fill('15');
    await expect(slider).toHaveValue('15');
    await expect(page.getByRole('button', { name: /Original Master/ })).toHaveAttribute('aria-pressed', 'true');

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Last ned Master/ }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^imagecreator-studio-.*\.(jpg|png|webp)$/);
  });
});

test.describe('LinkedIn Studio', () => {
  test('tom opplastingstilstand først, side-ved-side etter opplasting', async ({ page }) => {
    await openApp(page);
    await goToView(page, 'LinkedIn Studio');
    await expect(page.getByText('Last opp et bilde av deg selv for å starte')).toBeVisible();
    await expect(page.getByText('Original (Urørt referanse)')).toHaveCount(0);

    await page.getByLabel('Last opp portrettfoto').setInputFiles(FIXTURE_PATH);
    await expect(page.getByText('Original (Urørt referanse)')).toBeVisible();
    await expect(page.getByText(/Arbeidsbilde/).first()).toBeVisible();
    await expect(page.getByText('Last opp et bilde av deg selv for å starte')).toHaveCount(0);
  });
});

test.describe('Innstillinger', () => {
  test('sier at nøkler lagres lokalt (ikke kryptert) og lagrer API-nøkkel på tvers av reload', async ({ page }) => {
    await openApp(page);
    await goToView(page, 'Innstillinger & Nøkler');
    await expect(page.getByText(/Lagres kun lokalt/).first()).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/kryptert/i);

    const key = page.getByLabel(/Hugging Face Token/);
    await key.fill('hf_e2e_test_token');
    await page.getByRole('button', { name: 'Lagre motor-innstillinger' }).click();
    await expect(page.getByText('Innstillinger lagret!')).toBeVisible();

    await page.reload();
    await goToView(page, 'Innstillinger & Nøkler');
    await expect(page.getByLabel(/Hugging Face Token/)).toHaveValue('hf_e2e_test_token');
  });
});

test.describe('PIN', () => {
  test('låsindikator vises når serveren er PIN-beskyttet, og låses opp med riktig PIN', async ({ page, mocks }) => {
    mocks.health = { pinProtected: true, pinAuthorized: false };
    await openApp(page);
    // Låsindikatoren i toppfeltet er kun synlig fra xl-bredde (skjult på mobil).
    const desktop = !isMobile(page);
    if (desktop) {
      const lock = page.getByRole('button', { name: /^PIN$/ });
      await expect(lock).toBeVisible();
      await expect(lock).toHaveAttribute('title', 'Server-API er beskyttet med PIN');
    }

    await goToView(page, 'Innstillinger & Nøkler');
    await expect(page.getByText('Server krever PIN for betalte nøkler')).toBeVisible();

    mocks.health = { pinProtected: true, pinAuthorized: true };
    await page.getByLabel(/Tilgangskode \/ PIN/).fill('1234');
    await page.getByRole('button', { name: 'Lagre motor-innstillinger' }).click();

    if (desktop) await expect(page.getByRole('button', { name: 'PIN OK' })).toBeVisible();
    await expect(page.getByText('Server-PIN aktiv & låst opp')).toBeVisible();
  });
});
