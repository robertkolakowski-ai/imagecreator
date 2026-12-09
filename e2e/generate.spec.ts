import { expect, goToView, openApp, test } from './helpers/app';

const PROMPT = 'Ung dame i beige ullkåpe foran Operaen i Oslo i blåtime';

async function typePrompt(page: import('@playwright/test').Page) {
  await page.getByPlaceholder(/Beskriv bildet du vil skape/).fill(PROMPT);
}

test.describe('Generering', () => {
  test('genererer et bilde som telles som brukerens eget og vises i galleriet', async ({ page, mocks, errors }) => {
    await openApp(page);
    await typePrompt(page);
    await page.getByRole('button', { name: 'Generer bilde' }).click();

    // Bildet fra mocken vises i studio
    const result = page.locator('img[src^="data:image/png"]').first();
    await expect(result).toBeVisible();
    expect(mocks.generateCalls).toBe(1);

    // Galleri-badge i navigasjonen teller 1 eget bilde
    await goToView(page, 'Galleri');
    const nav = page.getByRole('navigation', { name: /Hovedmeny|Hovednavigasjon \(mobil\)/ });
    await expect(nav.getByRole('button', { name: /^Galleri\s*1$/ })).toBeVisible();

    // Eget bilde i galleriet har ikke «Eksempel»-merke, mens forhåndsvisningene har det
    const ownCard = page.locator('article', { has: page.locator('img[src^="data:image/png"]') });
    await expect(ownCard).toHaveCount(1);
    await expect(ownCard.getByText('Eksempel', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Eksempel', { exact: true }).first()).toBeVisible();

    expect(errors).toEqual([]);
    expect(mocks.blocked).toEqual([]);
  });

  test('viser norsk feilbanner med «Prøv igjen», og lykkes etter at serveren er frisk', async ({ page, mocks }) => {
    mocks.generate = 'fail';
    await openApp(page);
    await typePrompt(page);
    await page.getByRole('button', { name: 'Generer bilde' }).click();

    const alert = page.getByRole('alert').filter({ hasText: 'Generering feilet' });
    await expect(alert).toBeVisible();
    const retry = alert.getByRole('button', { name: 'Prøv igjen' });
    await expect(retry).toBeVisible();

    mocks.generate = 'ok';
    await retry.click();
    await expect(page.locator('img[src^="data:image/png"]').first()).toBeVisible();
    await expect(alert).toBeHidden();
    expect(mocks.blocked).toEqual([]);
  });

  test('429 fra serveren gir en vennlig norsk melding', async ({ page, mocks }) => {
    // APP-BUG: ved HTTP 429 faller klienten videre til direkte leverandørkall fra nettleseren
    // (imageEngine.ts: `!serverHttpOk` -> browserDirect*). Når de feiler, vises «Failed to fetch»-meldingen
    // («Får ikke kontakt med serveren») i stedet for «For mange forespørsler». Fjern fixme når 429 respekteres.
    test.fixme(true, 'Bug: 429 maskeres av nettleser-fallback; riktig melding vises ikke');
    mocks.generate = 'rate';
    await openApp(page);
    await typePrompt(page);
    await page.getByRole('button', { name: 'Generer bilde' }).click();

    const alert = page.getByRole('alert').filter({ hasText: 'Generering feilet' });
    await expect(alert).toContainText(/For mange forespørsler/);
    await expect(alert).toContainText(/prøv igjen/i);
    expect(mocks.blocked).toEqual([]);
  });
});
