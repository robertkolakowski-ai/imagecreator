import { expect, expectNoSidewaysScroll, menu, PHOTO, test } from './app';

test('Profilbilde lages av eget bilde med valgte klær', async ({ page, imageService }) => {
  await page.getByRole('button', { name: /^Profilbilde/ }).click();
  await page.locator('input[type=file]').first().setInputFiles(PHOTO);
  await expect(page.getByAltText('Bildet ditt')).toBeVisible();
  await page.getByRole('button', { name: 'Marineblå blazer' }).click();
  await expectNoSidewaysScroll(page);
  await page.getByRole('button', { name: 'Lag profilbilde', exact: true }).click();

  await expect.poll(() => imageService.requests.length).toBe(1);
  expect(imageService.requests[0].referenceImageDataUrl).toMatch(/^data:image\//);
  expect(imageService.requests[0].masterPrompt).toMatch(/blazer/i);

  await menu(page, 'Bilder').click();
  await expect(page.getByRole('article').filter({ hasNotText: 'Eksempel' })).toHaveCount(1);
});

test('Interiør tar med bildet og ønskene videre til Lag', async ({ page, imageService }) => {
  await page.getByRole('button', { name: /^Interiør/ }).click();
  await page.getByLabel('Last opp bilde').setInputFiles(PHOTO);
  await expect(page.getByAltText('Opplastet rom')).toBeVisible();

  const next = page.getByRole('button', { name: 'Fortsett', exact: true });
  await expect(next).toBeDisabled();
  await page.getByLabel(/^Hva ønsker du å endre/).fill('lysere vegger og en lesekrok');
  await expectNoSidewaysScroll(page);
  await next.click();

  await expect(page.getByRole('textbox', { name: 'Hva vil du endre?' })).toHaveValue(/lysere vegger og en lesekrok/);
  await page.getByRole('button', { name: 'Endre bildet', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Bildet ditt' })).toBeVisible();
  expect(imageService.requests[0].referenceImageDataUrl).toMatch(/^data:image\//);
});

test('et interiørprosjekt kan lagres og åpnes igjen', async ({ page }) => {
  await page.getByRole('button', { name: /^Interiør/ }).click();
  const wishes = page.getByLabel(/^Hva ønsker du å skape/);
  await wishes.fill('en lun lesekrok');
  await page.getByText('Prosjekter', { exact: true }).click();
  await page.getByLabel('Prosjektnavn').fill('Hytta');
  await page.getByRole('button', { name: 'Lagre prosjekt', exact: true }).click();
  await expect(page.getByText('Hytta', { exact: true })).toBeVisible();

  await page.reload();
  await expect(wishes).toHaveValue('');
  await page.getByText('Prosjekter', { exact: true }).click();
  await page.getByRole('button', { name: 'Åpne', exact: true }).click();
  await expect(wishes).toHaveValue('en lun lesekrok');
});

test('gratis video lages på telefonen og kan spilles av', async ({ page }) => {
  await page.getByRole('button', { name: /^Video/ }).click();
  await page.getByRole('button', { name: /^Zoom ut/ }).click();
  await expectNoSidewaysScroll(page);
  await page.getByRole('button', { name: 'Lag video', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Videoen din' })).toBeVisible({ timeout: 25_000 });
  const video = page.locator('video');
  await expect(video).toHaveAttribute('src', /^blob:/);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.videoWidth)).toBeGreaterThan(0);
});
