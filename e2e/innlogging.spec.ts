import { createImage, expect, expectNoSidewaysScroll, menu, test as base } from './app';
import { AccountService } from './konto';

const test = base.extend<{ account: AccountService }>({
  account: async ({ page, imageService: _ready }, use) => {
    const account = new AccountService();
    await account.install(page);
    await use(account);
  },
});

test('innlogging med Google lagrer bildet i kontoen, og utlogging viser første side', async ({ page, account }) => {
  await expectNoSidewaysScroll(page);
  await page.getByRole('button', { name: 'Fortsett med Google' }).click();
  await expect(page.getByRole('button', { name: 'Min konto. Innlogget som Kari Nordmann' })).toBeVisible();
  await expect(page.getByText('Alt er lagret')).toBeVisible();

  // Serveren må få innloggingen for å vite at brukeren er godkjent.
  const generate = page.waitForRequest('**/api/generate');
  await createImage(page, 'rød hytte ved fjorden');
  expect((await generate).headers().authorization).toMatch(/^Bearer /);
  await expect.poll(() => account.rows.filter((row) => row.kind === 'image').length).toBe(1);
  expect(account.files.size).toBe(1);
  expect(account.rows[0].blobs).toHaveLength(1);
  await menu(page, 'Bilder').click();
  await expect(page.getByText('Bildene er lagret i kontoen din.')).toBeVisible();

  await page.getByRole('button', { name: /^Min konto/ }).click();
  await page.getByRole('button', { name: 'Logg ut' }).click();
  await expect(page.getByRole('button', { name: 'Fortsett uten konto' })).toBeVisible();
  expect(account.signedOut).toBe(true);
});

test('en konto som ikke er godkjent, lagrer bare i nettleseren', async ({ page, account }) => {
  account.approved = false;
  await page.getByRole('button', { name: 'Fortsett med Google' }).click();
  await expect(page.getByText('Venter på godkjenning')).toBeVisible();

  await createImage(page, 'rød hytte ved fjorden');
  await menu(page, 'Bilder').click();
  await expect(page.getByText('Bildene ligger bare i denne nettleseren.')).toBeVisible();
  await expect(page.getByRole('article').filter({ hasText: 'rød hytte ved fjorden' })).toBeVisible();
  expect(account.rows).toEqual([]);
  expect(account.files.size).toBe(0);
});

test('appen kan brukes uten konto', async ({ page, account }) => {
  await page.getByRole('button', { name: 'Fortsett uten konto' }).click();
  await createImage(page, 'rød hytte ved fjorden');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Lag et nytt bilde' })).toBeVisible();
  expect(account.rows).toEqual([]);
});
