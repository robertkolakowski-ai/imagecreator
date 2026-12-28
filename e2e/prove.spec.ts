import { expect, expectNoSidewaysScroll, menu, PHOTO, test } from './app';

test('Prøven kjører oppgavene, og vurderingene er der etter ny innlasting', async ({ page, imageService }) => {
  test.slow();
  const openTrial = async () => {
    await menu(page, 'Meg').click();
    await page.getByRole('button', { name: /^Prøven/ }).click();
  };
  await openTrial();
  // Uten nøkkel kan en betalt prøve ikke startes.
  await expect(page.getByRole('button', { name: 'Legg inn nøkkel fra fal.ai' })).toBeVisible();
  await page.getByRole('button', { name: 'Gratis', exact: true }).click();
  await expect(page.getByText('4 oppgaver hoppes over fordi bildene mangler.')).toBeVisible();
  await page.getByLabel('Velg bilde: En gruppe').setInputFiles(PHOTO);
  await expect(page.getByText('2 oppgaver hoppes over fordi bildene mangler.')).toBeVisible();

  await page.getByRole('button', { name: 'Start prøven med 22 oppgaver', exact: true }).click();
  await expect(page.getByText('22 bilder laget')).toBeVisible({ timeout: 60_000 });
  expect(imageService.requests).toHaveLength(22);
  expect(imageService.requests.filter((r) => r.referenceImageDataUrl)).toHaveLength(12);

  await page.getByRole('group', { name: 'Vurder oppgave 1', exact: true }).getByRole('button', { name: 'Riktig' }).click();
  await page.getByRole('group', { name: 'Vurder oppgave 2', exact: true }).getByRole('button', { name: 'Feil' }).click();
  await page.getByRole('button', { name: 'Endret for mye' }).click();
  await expect(page.getByText('1 riktige av 2 vurderte')).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.waitForTimeout(600);
  await page.reload();
  await openTrial();
  await expect(page.getByText('1 riktige av 2 vurderte')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Endret for mye' })).toHaveAttribute('aria-pressed', 'true');
});
