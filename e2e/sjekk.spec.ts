import { createImage, expect, expectNoSidewaysScroll, menu, PHOTO, test } from './app';

const useKey = async (page: import('@playwright/test').Page) => {
  await page.evaluate(() => localStorage.setItem('imagecreator_api_keys_v1', JSON.stringify({ falKey: 'prøvenøkkel' })));
  await page.reload();
};

test('appen sier fra når endringen ikke ble gjort, og «Prøv igjen» retter på originalen', async ({ page, imageService }) => {
  await useKey(page);
  imageService.costOre = 40;
  imageService.checkReply = { ok: true, problemNo: 'Brillene er fortsatt der.', fixNo: 'Fjern brillene helt.', costOre: 1 };
  await page.getByRole('button', { name: /^Endre et bilde/ }).click();
  await page.locator('input[type=file]').first().setInputFiles(PHOTO);
  await page.getByRole('textbox', { name: 'Hva vil du endre?' }).fill('fjern brillene');
  await page.getByRole('button', { name: /^Endre bildet/ }).click();

  await expect(page.getByText('Brillene er fortsatt der.')).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(imageService.requests).toHaveLength(1);
  expect(imageService.checks[0].prompt).toBe('fjern brillene');
  expect(imageService.checks[0].originalDataUrl).toMatch(/^data:image\/jpeg/);

  imageService.checkReply = { ok: true, problemNo: '', fixNo: '', costOre: 1 };
  await page.getByRole('button', { name: 'Prøv igjen, ca. 40 øre' }).click();
  await expect(page.getByText('Sjekket: Fant ingen tydelige feil.')).toBeVisible();
  expect(imageService.requests).toHaveLength(2);
  expect(imageService.requests[1].referenceImageDataUrl).toBe(imageService.requests[0].referenceImageDataUrl);
  expect(imageService.requests[1].masterPrompt).not.toBe(imageService.requests[0].masterPrompt);
});

test('gratis bilder sjekkes ikke, og sjekken kan slås av', async ({ page, imageService }) => {
  await useKey(page);
  await createImage(page, 'rød hytte');
  expect(imageService.checks).toHaveLength(0);

  await menu(page, 'Meg').click();
  await page.getByRole('button', { name: /^Forbruk/ }).click();
  const setting = page.getByRole('checkbox', { name: /^Sjekk om bildet/ });
  await expect(setting).toBeChecked();
  await setting.uncheck();
  await expectNoSidewaysScroll(page);
  await page.reload();
  await menu(page, 'Meg').click();
  await page.getByRole('button', { name: /^Forbruk/ }).click();
  await expect(setting).not.toBeChecked();
});
