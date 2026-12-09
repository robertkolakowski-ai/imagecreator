import { FIXTURE_PATH } from './helpers/mocks';
import { expect, goToView, openApp, test } from './helpers/app';

test.describe('Promptbibliotek', () => {
  test('viser 305 prompter, søk filtrerer og «Bruk i Studio» fyller promptfeltet', async ({
    page,
  }) => {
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
    await expect(page.getByRole('button', { name: /Original Master/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    const slider = page.getByRole('slider', { name: 'Eksponering' });
    await slider.fill('15');
    await expect(slider).toHaveValue('15');
    await expect(page.getByRole('button', { name: /Original Master/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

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
  test('sier at nøkler lagres lokalt (ikke kryptert) og lagrer API-nøkkel på tvers av reload', async ({
    page,
  }) => {
    await openApp(page);
    await goToView(page, 'Innstillinger & Nøkler');
    await expect(page.getByText(/Lagres kun lokalt/).first()).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Kryptert med passfrase');
    await expect(page.getByRole('radio', { name: /Husk nøklene på denne enheten/ })).toBeChecked();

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
  test('låsindikator vises når serveren er PIN-beskyttet, og låses opp med riktig PIN', async ({
    page,
    mocks,
  }) => {
    mocks.health = { pinProtected: true, pinAuthorized: false };
    await openApp(page);
    // Låsindikatoren i toppfeltet er synlig på alle skjermbredder (også mobil).
    const lock = page.getByRole('button', { name: /^PIN$/ });
    await expect(lock).toBeVisible();
    await expect(lock).toHaveAttribute('title', 'Server-API er beskyttet med PIN');

    await goToView(page, 'Innstillinger & Nøkler');
    await expect(page.getByText('Server krever PIN for betalte nøkler')).toBeVisible();

    mocks.health = { pinProtected: true, pinAuthorized: true };
    await page.getByLabel(/Tilgangskode \/ PIN/).fill('1234');
    await page.getByRole('button', { name: 'Lagre motor-innstillinger' }).click();

    await expect(page.getByRole('button', { name: 'PIN OK' })).toBeVisible();
    await expect(page.getByText('Server-PIN aktiv & låst opp')).toBeVisible();
  });
});

test.describe('Lagring av API-nøkler', () => {
  test('«Bare denne økten» fjerner kopien på enheten og viser sann status', async ({ page }) => {
    await openApp(page);
    await goToView(page, 'Innstillinger & Nøkler');
    await page.getByLabel(/Hugging Face Token/).fill('hf_session_token');
    await page.getByRole('button', { name: 'Lagre motor-innstillinger' }).click();
    await expect(page.getByText('Innstillinger lagret!')).toBeVisible();

    await page.getByRole('radio', { name: /Bare denne økten/ }).check();
    await expect(page.getByText('Bare denne økten').first()).toBeVisible();

    const stored = await page.evaluate(() => ({
      local: localStorage.getItem('imagecreator_api_keys_v1'),
      session: sessionStorage.getItem('imagecreator_api_keys_v1'),
    }));
    expect(stored.local).toBeNull();
    expect(stored.session).toContain('hf_session_token');

    // Samme fane etter reload: sessionStorage består
    await page.reload();
    await goToView(page, 'Innstillinger & Nøkler');
    await expect(page.getByLabel(/Hugging Face Token/)).toHaveValue('hf_session_token');
  });

  test('passfrase: nøklene krypteres, låses opp med riktig passfrase og kan glemmes', async ({
    page,
  }) => {
    await openApp(page);
    await goToView(page, 'Innstillinger & Nøkler');
    await page.getByLabel(/Hugging Face Token/).fill('hf_secret_for_vault');
    await page.getByRole('button', { name: 'Lagre motor-innstillinger' }).click();
    await expect(page.getByText('Innstillinger lagret!')).toBeVisible();

    await page.getByRole('button', { name: /Beskytt den lagrede kopien med passfrase/ }).click();
    await page.getByLabel(/Ny passfrase/).fill('min lange passfrase');
    await page.getByLabel('Gjenta passfrasen').fill('min lange passfrase');
    await page.getByRole('button', { name: 'Slå på passfrase' }).click();
    await expect(page.getByText('Kryptert med passfrase').first()).toBeVisible();

    const raw = await page.evaluate(() => ({
      plain: localStorage.getItem('imagecreator_api_keys_v1'),
      vault: localStorage.getItem('imagecreator_api_keys_vault_v1'),
    }));
    expect(raw.plain).toBeNull();
    expect(raw.vault).not.toContain('hf_secret_for_vault');

    await page.reload();
    const unlock = page.getByRole('region', { name: 'Lås opp lagrede nøkler' });
    await expect(unlock).toBeVisible();
    await unlock.getByLabel('Passfrase').fill('feil passfrase her');
    await unlock.getByRole('button', { name: 'Lås opp' }).click();
    await expect(unlock.getByRole('alert')).toContainText('Feil passfrase');

    await unlock.getByLabel('Passfrase').fill('min lange passfrase');
    await unlock.getByRole('button', { name: 'Lås opp' }).click();
    await expect(unlock).toHaveCount(0);
    await goToView(page, 'Innstillinger & Nøkler');
    await expect(page.getByLabel(/Hugging Face Token/)).toHaveValue('hf_secret_for_vault');

    await page.getByRole('button', { name: 'Glem nøklene' }).click();
    await page.getByRole('button', { name: 'Ja, glem nøklene' }).click();
    await expect(page.getByLabel(/Hugging Face Token/)).toHaveValue('');
    const after = await page.evaluate(() => localStorage.getItem('imagecreator_api_keys_vault_v1'));
    expect(after).toBeNull();
  });
});
