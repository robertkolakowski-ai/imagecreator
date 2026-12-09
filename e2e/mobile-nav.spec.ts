import { expect, isMobile, openApp, test } from './helpers/app';

test.describe('Mobilnavigasjon', () => {
  test.beforeEach(({ page }) => {
    test.skip(!isMobile(page), 'Kun mobil');
  });

  test('bunnmenyen bytter visning', async ({ page }) => {
    await openApp(page);
    const nav = page.getByRole('navigation', { name: 'Hovednavigasjon (mobil)' });
    await expect(nav.getByRole('button', { name: 'Studio' })).toHaveAttribute(
      'aria-current',
      'page'
    );

    await nav.getByRole('button', { name: /^Prompts/ }).click();
    await expect(page.getByText(/profesjonelle prompter/)).toBeVisible();
    await expect(nav.getByRole('button', { name: /^Prompts/ })).toHaveAttribute(
      'aria-current',
      'page'
    );

    await nav.getByRole('button', { name: /^Galleri/ }).click();
    await expect(page.getByText(/Studio-galleri/)).toBeVisible();

    await nav.getByRole('button', { name: /^Interiør/ }).click();
    await expect(page.getByText('Se nye muligheter i rommet ditt')).toBeVisible();
  });

  test('«Mer»-arket åpner med alle sider og lukkes med Escape', async ({ page }) => {
    await openApp(page);
    const nav = page.getByRole('navigation', { name: 'Hovednavigasjon (mobil)' });
    const more = nav.getByRole('button', { name: 'Mer' });
    await more.click();
    const sheet = page.getByRole('dialog', { name: 'Flere sider' });
    await expect(sheet).toBeVisible();
    for (const label of [
      'LinkedIn Studio',
      'Mørkerom & Pensel',
      'Video',
      'Guide',
      'Innstillinger & Nøkler',
    ]) {
      await expect(sheet.getByRole('button', { name: label, exact: true })).toBeVisible();
    }
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(more).toBeFocused();

    await more.click();
    await sheet.getByRole('button', { name: 'Video', exact: true }).click();
    await expect(sheet).toBeHidden();
    await expect(more).toHaveAttribute('aria-expanded', 'false');
  });
});
