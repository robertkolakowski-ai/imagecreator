import { createImage, expect, expectNoSidewaysScroll, menu, test } from './app';

test('endringer samles på ett kort, og man kan gå tilbake og endre en tidligere versjon', async ({ page, imageService }) => {
  await createImage(page, 'rød hytte ved fjorden');
  await page.getByRole('button', { name: 'Endre', exact: true }).click();
  const words = page.getByRole('textbox', { name: 'Hva vil du endre?' });
  const change = async (text: string) => {
    await words.fill(text);
    await page.getByRole('button', { name: /^Endre bildet/ }).click();
    await expect(words).toHaveValue('');
  };
  await change('gjør himmelen rosa');
  await change('legg til en båt');
  const strip = page.getByRole('group', { name: 'Versjoner av bildet' });
  await expect(strip.getByRole('button')).toHaveCount(3);
  await expect(page.getByText('Versjon 3 av 3')).toBeVisible();
  await expectNoSidewaysScroll(page);

  await strip.getByRole('button', { name: /^Versjon 1:/ }).click();
  await expect(page.getByText('Versjon 1 av 3')).toBeVisible();
  await change('lag nordlys');
  await expect(page.getByText('Versjon 4 av 4')).toBeVisible();
  expect(imageService.requests).toHaveLength(4);

  await menu(page, 'Bilder').click();
  const card = page.getByRole('article');
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('lag nordlys');
  await card.getByRole('button', { name: 'Forrige versjon' }).click();
  await expect(card).toContainText('legg til en båt');
  await expectNoSidewaysScroll(page);

  await card.getByRole('button', { name: 'Mer' }).click();
  await card.getByRole('button', { name: 'Slett denne versjonen' }).click();
  await expect(card).toContainText('Versjon 3 av 3');
  await card.getByRole('button', { name: 'Slett alle 3 versjonene' }).click();
  await expect(page.getByRole('button', { name: 'Forrige versjon' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Angre' }).click();
  await expect(card).toHaveCount(1);
  await page.waitForTimeout(400);
  await page.reload();
  await menu(page, 'Bilder').click();
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('Versjon 4 av 4');
});
