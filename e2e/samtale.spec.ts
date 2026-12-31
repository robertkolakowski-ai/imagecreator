import { createImage, expect, expectNoSidewaysScroll, test } from './app';

test('neste endring skrives under den forrige, og «litt mindre» blir forstått', async ({ page, imageService }) => {
  await createImage(page, 'rød hytte ved fjorden');
  await page.getByRole('button', { name: 'Endre', exact: true }).click();
  const words = page.getByRole('textbox', { name: 'Hva vil du endre?' });
  const steps = page.getByRole('list', { name: 'Endringer til nå' });
  await expect(steps).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Litt mindre' })).toHaveCount(0);

  await words.fill('gjør himmelen mørkere');
  await page.getByRole('button', { name: /^Endre bildet/ }).click();
  await expect(steps.getByRole('listitem')).toHaveText(['gjør himmelen mørkere']);

  await page.getByRole('button', { name: 'Litt mindre' }).click();
  await page.getByRole('button', { name: /^Endre bildet/ }).click();
  await expect(steps.getByRole('listitem')).toHaveText(['gjør himmelen mørkere', 'Litt mindreForstått som: gjør himmelen litt lysere']);
  await expect(page.getByRole('img', { name: 'gjør himmelen litt lysere', exact: true }).first()).toBeInViewport({ ratio: 0.9 });
  await expectNoSidewaysScroll(page);
  expect(imageService.requests).toHaveLength(3);

  // Går man tilbake, følger samtalen med.
  await page.getByRole('button', { name: /^Versjon 2:/ }).click();
  await expect(steps.getByRole('listitem')).toHaveCount(1);
  await page.getByRole('button', { name: /^Versjon 1:/ }).click();
  await expect(steps).toHaveCount(0);
});
