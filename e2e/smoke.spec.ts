import { expect, goToView, openApp, test } from './helpers/app';

const VIEWS: Array<{ label: string; marker: RegExp }> = [
  { label: 'Skaperstudio', marker: /Generer bilde/ },
  { label: 'Promptbibliotek', marker: /profesjonelle prompter/ },
  { label: 'Interiør', marker: /Se nye muligheter i rommet ditt/ },
  { label: 'LinkedIn Studio', marker: /Last opp et bilde av deg selv/ },
  { label: 'Mørkerom & Pensel', marker: /Last ned Master/ },
  { label: 'Video', marker: /Startbilde \(Start-Frame\)/ },
  { label: 'Galleri', marker: /Studio-galleri/ },
  { label: 'Guide', marker: /Alt du kan skape/ },
  { label: 'Innstillinger & Nøkler', marker: /Lagres kun lokalt/ },
];

test.describe('Smoke', () => {
  test('alle visninger åpner uten sidefeil eller konsollfeil', async ({ page, mocks, errors }) => {
    await openApp(page);
    for (const v of VIEWS) {
      await test.step(v.label, async () => {
        await goToView(page, v.label);
        await expect(page.getByText(v.marker).first()).toBeVisible();
        await expect(page.getByText('Noe gikk galt')).toHaveCount(0);
      });
    }
    expect(errors).toEqual([]);
    expect(mocks.blocked).toEqual([]);
  });
});
