import { createImage, expect, expectNoSidewaysScroll, menu, PHOTO, test } from './app';

test.describe('Lag', () => {
  test('et nytt bilde havner i Bilder og er der etter ny innlasting', async ({ page, imageService }) => {
    await createImage(page, 'rød hytte ved fjorden');
    expect(imageService.requests).toHaveLength(1);
    expect(imageService.requests[0].masterPrompt).not.toBe('');
    expect(imageService.requests[0].referenceImageDataUrl).toBeNull();
    await expectNoSidewaysScroll(page);

    const card = page.getByRole('article').filter({ hasText: 'rød hytte ved fjorden' });
    await menu(page, 'Bilder').click();
    await expect(card).toBeVisible();

    await page.reload();
    await menu(page, 'Bilder').click();
    await expect(card).toBeVisible();
  });

  test('en feil vises, og «Prøv igjen» lager bildet', async ({ page, imageService }) => {
    imageService.error = 'Bildetjenesten er opptatt.';
    await page.getByRole('button', { name: /^Lag et nytt bilde/ }).click();
    const prompt = page.getByRole('textbox', { name: 'Hva vil du lage?' });
    await prompt.fill('rød hytte ved fjorden');
    const create = page.getByRole('button', { name: 'Lag bilde', exact: true });
    await create.click();

    await expect(page.getByText('Bildetjenesten er opptatt.')).toBeVisible();
    await expect(prompt).toHaveValue('rød hytte ved fjorden');
    await expect(create).toBeEnabled();

    imageService.error = null;
    await page.getByRole('button', { name: 'Prøv igjen' }).click();
    await expect(page.getByRole('heading', { name: 'Bildet ditt' })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
    expect(imageService.requests[1].masterPrompt).toBe(imageService.requests[0].masterPrompt);
  });

  test('«Avbryt» stopper ventingen uten feilmelding', async ({ page, imageService }) => {
    imageService.hang = true;
    await page.getByRole('button', { name: /^Lag et nytt bilde/ }).click();
    const prompt = page.getByRole('textbox', { name: 'Hva vil du lage?' });
    await prompt.fill('rød hytte ved fjorden');
    const create = page.getByRole('button', { name: 'Lag bilde', exact: true });
    await create.click();
    await expect.poll(() => imageService.requests.length).toBe(1);
    await page.getByRole('button', { name: 'Avbryt' }).click();

    await expect(create).toBeEnabled();
    await expect(prompt).toHaveValue('rød hytte ved fjorden');
    await expect(page.getByRole('alert')).toHaveCount(0);
    // Appen skal ikke ha gått videre til en annen tjeneste.
    expect(imageService.requests).toHaveLength(1);
  });
});

test.describe('Endre', () => {
  test('et eget bilde endres med ord, og originalen beholdes', async ({ page, imageService }) => {
    await page.getByRole('button', { name: /^Endre et bilde/ }).click();
    await expect(page.getByRole('heading', { name: 'Hvilket bilde vil du endre?' })).toBeVisible();
    await page.locator('input[type=file]').first().setInputFiles(PHOTO);

    await page.getByRole('textbox', { name: 'Hva vil du endre?' }).fill('gjør himmelen rosa');
    await expectNoSidewaysScroll(page);
    await page.getByRole('button', { name: 'Endre bildet', exact: true }).click();
    await expect(page.getByText('Endringen er lagret som en ny versjon.')).toBeVisible();

    expect(imageService.requests).toHaveLength(1);
    expect(imageService.requests[0].referenceImageDataUrl).toMatch(/^data:image\//);

    await menu(page, 'Bilder').click();
    const own = page.getByRole('article').filter({ hasNotText: 'Eksempel' });
    await expect(own).toHaveCount(1);
    await expect(own).toContainText('gjør himmelen rosa');
    await expect(own).toContainText('Versjon 2 av 2');
    await own.getByRole('button', { name: 'Forrige versjon' }).click();
    await expect(own.getByRole('heading')).toHaveText('hytte');
  });
});

test.describe('Bilder', () => {
  test.beforeEach(async ({ page }) => {
    await createImage(page, 'rød hytte ved fjorden');
    await menu(page, 'Bilder').click();
  });

  test('søk og favoritter finner bildet', async ({ page }) => {
    const cards = page.getByRole('article');
    const own = cards.filter({ hasText: 'rød hytte ved fjorden' });
    await expectNoSidewaysScroll(page);

    await own.getByRole('button', { name: 'Legg i favoritter' }).click();
    await expect(own.getByRole('button', { name: 'Fjern fra favoritter' })).toBeVisible();
    await page.getByRole('button', { name: 'Favoritter', exact: true }).click();
    await expect(own).toBeVisible();

    await page.getByRole('button', { name: /^Alle/ }).click();
    await page.getByPlaceholder('Søk i bildene').fill('hytte ved fjorden');
    await expect(cards).toHaveCount(1);
    await expect(own).toBeVisible();
  });

  test('et slettet bilde kan hentes tilbake', async ({ page }) => {
    const own = page.getByRole('article').filter({ hasText: 'rød hytte ved fjorden' });
    await own.getByRole('button', { name: 'Mer' }).click();
    await own.getByRole('button', { name: 'Slett' }).click();
    await expect(own).toHaveCount(0);

    await page.getByRole('button', { name: 'Angre' }).click();
    await expect(own).toHaveCount(1);
    await page.reload();
    await menu(page, 'Bilder').click();
    await expect(own).toHaveCount(1);
  });

  test('«Endre» åpner det samme bildet', async ({ page }) => {
    const own = page.getByRole('article').filter({ hasText: 'rød hytte ved fjorden' });
    const title = await own.getByRole('heading').innerText();
    await own.getByRole('button', { name: 'Endre' }).click();
    await expect(page.getByRole('textbox', { name: 'Hva vil du endre?' })).toBeVisible();
    await expect(page.getByRole('img', { name: title, exact: true }).first()).toBeVisible();
  });
});

test('eksemplene forsvinner når man har egne bilder, og kan vises igjen', async ({ page }) => {
  const cards = page.getByRole('article');
  await menu(page, 'Bilder').click();
  await expect(cards.filter({ hasText: 'Eksempel' }).first()).toBeVisible();

  await menu(page, 'Lag').click();
  await createImage(page, 'rød hytte ved fjorden');
  await menu(page, 'Bilder').click();
  await expect(cards).toHaveCount(1);
  await page.getByRole('button', { name: 'Laget', exact: true }).click();
  await expect(cards).toHaveCount(1);

  await page.getByRole('button', { name: 'Alle (1)' }).click();
  await page.getByRole('button', { name: 'Vis eksemplene' }).click();
  await expect(cards.filter({ hasText: 'Eksempel' }).first()).toBeVisible();
});

test.describe('Påbegynt arbeid er der når appen åpnes igjen', () => {
  test('i Lag', async ({ page }) => {
    await page.getByRole('button', { name: /^Lag et nytt bilde/ }).click();
    const prompt = page.getByRole('textbox', { name: 'Hva vil du lage?' });
    await prompt.fill('rød hytte ved fjorden');
    await page.waitForTimeout(600);
    await page.reload();
    await expect(prompt).toHaveValue('rød hytte ved fjorden');
  });

  test('i Endre', async ({ page }) => {
    await page.getByRole('button', { name: /^Endre et bilde/ }).click();
    await page.locator('input[type=file]').first().setInputFiles(PHOTO);
    const prompt = page.getByRole('textbox', { name: 'Hva vil du endre?' });
    await prompt.fill('gjør himmelen rosa');
    await page.waitForTimeout(600);
    await page.reload();
    await expect(prompt).toHaveValue('gjør himmelen rosa');
    await expect(page.getByRole('img', { name: 'hytte' }).first()).toBeVisible();
  });

  test('i Profilbilde', async ({ page }) => {
    await page.getByRole('button', { name: /^Profilbilde/ }).click();
    await page.locator('input[type=file]').first().setInputFiles(PHOTO);
    await expect(page.getByRole('img', { name: 'Bildet ditt' })).toBeVisible();
    const note = page.getByRole('textbox', { name: /Noe mer/ });
    await note.fill('litt varmere smil');
    await page.waitForTimeout(600);
    await page.reload();
    await expect(note).toHaveValue('litt varmere smil');
    await expect(page.getByRole('img', { name: 'Bildet ditt' })).toBeVisible();
  });
});

test('prisen står på knappen når bildet koster penger', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('imagecreator_api_keys_v1', JSON.stringify({ falKey: 'prøvenøkkel' })));
  await page.reload();
  await page.getByRole('button', { name: /^Lag et nytt bilde/ }).click();
  await page.getByRole('textbox', { name: 'Hva vil du lage?' }).fill('rød hytte ved fjorden');
  await expect(page.getByRole('button', { name: 'Lag bilde', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /^Studio HD|38 øre/ }).first().click();
  await expect(page.getByRole('button', { name: /^Lag bilde, .*\d+ øre/ })).toBeVisible();
});

test('«Finn en idé» henter én kategori om gangen, og søket går gjennom alle', async ({ page }) => {
  const loaded: string[] = [];
  page.on('request', (r) => loaded.push(new URL(r.url()).pathname));
  await page.getByRole('button', { name: /^Lag et nytt bilde/ }).click();
  await page.getByRole('button', { name: 'Finn en idé' }).click();
  await page.getByRole('button', { name: 'Søk i alle ideene' }).click();
  await expect(page.getByRole('article')).toHaveCount(24);
  expect(loaded.some((p) => p.includes('/portrait-'))).toBe(true);
  expect(loaded.some((p) => p.includes('/animation-'))).toBe(false);

  await page.getByPlaceholder(/Søk på norsk/).fill('drone');
  await expect(page.getByRole('article').filter({ hasText: /drone/i }).first()).toBeVisible();
  expect(loaded.some((p) => p.includes('/animation-'))).toBe(true);
});

test('«Meld fra om feil» lager en tekst med den siste feilen, uten det man skrev i Lag', async ({ page, imageService }) => {
  imageService.error = 'Bildetjenesten er opptatt.';
  await page.getByRole('button', { name: /^Lag et nytt bilde/ }).click();
  await page.getByRole('textbox', { name: 'Hva vil du lage?' }).fill('hemmelig bursdagsbilde');
  await page.getByRole('button', { name: 'Lag bilde', exact: true }).click();
  await expect(page.getByText('Bildetjenesten er opptatt.')).toBeVisible();

  await menu(page, 'Meg').click();
  await page.getByRole('button', { name: /^Hjelp/ }).click();
  await page.getByRole('textbox', { name: 'Hva skjedde?' }).fill('Det kom ikke noe bilde');
  await page.getByText('Se hele teksten').click();
  const report = page.locator('pre');
  await expect(report).toContainText('Det kom ikke noe bilde');
  await expect(report).toContainText('Lag et nytt bilde: Error: Bildetjenesten er opptatt.');
  await expect(report).not.toContainText('hemmelig');
});
