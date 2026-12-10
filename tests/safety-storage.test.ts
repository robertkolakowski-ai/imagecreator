import test from 'node:test';
import assert from 'node:assert/strict';
import { interpretStudioInstructionServer } from '../server/intentInterpreter';
import { executeServerImageSynthesis } from '../server/providers';
import { executeVisionPhotoCritic, executeImageToVideo } from '../server/studioTools';
import { loadAllStoredUserItems, saveAllStoredUserItems, loadAllRecipes, saveAllRecipes } from '../src/services/storageDb';

test('tolking og bildekritikk kaller ikke betalte tjenester uten uttrykkelig valg', async () => {
  const oldFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('Uventet nettverkskall'); };
  try {
    const intent = await interpretStudioInstructionServer({ rawPrompt: 'Et rom med dagslys', isImageEdit: false, genre: 'interior', apiKeys: { openaiKey: 'test', geminiKey: 'test' } });
    assert.ok(intent);
    const critic = await executeVisionPhotoCritic({ imageDataUrl: 'data:image/png;base64,AA==', originalPrompt: '', genre: 'interior', openaiKey: 'test' });
    assert.equal(critic.usedVisionLlm, false);
  } finally { globalThis.fetch = oldFetch; }
});

test('gratisnivå velger ikke betalt leverandør eller autentisert HF-router', async () => {
  const oldFetch = globalThis.fetch;
  const urls: string[] = [];
  globalThis.fetch = async (input) => { urls.push(String(input)); throw new Error('fetch failed'); };
  try {
    const result = await executeServerImageSynthesis({ masterPrompt: 'test', negativePrompt: '', width: 512, height: 512, seed: 1, qualityTier: 'free', activeProvider: 'fal', apiKeys: { falKey: 'test', hfToken: 'hf_test' } });
    assert.equal(result.allowBrowserFallback, true);
    assert.ok(!urls.some(url => /fal\.run|router\.huggingface/.test(url)));
    const invalid = await executeServerImageSynthesis({ masterPrompt: '', negativePrompt: '', width: 1, height: 1, seed: 1, qualityTier: 'invalid' as never });
    assert.equal(invalid.allowBrowserFallback, false);
  } finally { globalThis.fetch = oldFetch; }
});

test('betalt video faller ikke over til en annen betalt modell', async () => {
  const oldFetch = globalThis.fetch;
  const urls: string[] = [];
  globalThis.fetch = async (input) => { urls.push(String(input)); return new Response('{}', { status: 500 }); };
  try {
    const result = await executeImageToVideo({ imageDataUrl: 'data:image/png;base64,AA==', motionPrompt: 'test', engine: 'kling_fal', falKey: 'test' });
    assert.equal(result.ok, false);
    assert.equal(result.allowBrowserFallback, false);
    assert.ok(!urls.some(url => url.includes('fal-ai/ltx-video')));
  } finally { globalThis.fetch = oldFetch; }
});

test('lagringsfeil varsles og skriving feiler uten å overskrive eldre data', async () => {
  const values = new Map<string, string>();
  values.set('imagecreator_user_items_v1', '[]');
  values.set('imagecreator_user_recipes_v1', '[]');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => values.set(k, v), removeItem: (k: string) => values.delete(k) } });
  let galleryWarning = ''; let recipeWarning = '';
  await loadAllStoredUserItems(message => { galleryWarning = message; });
  await loadAllRecipes(message => { recipeWarning = message; });
  assert.match(galleryWarning, /pause/);
  assert.match(recipeWarning, /pause/);
  await assert.rejects(saveAllStoredUserItems([]), /kunne ikke lagres/i);
  await assert.rejects(saveAllRecipes([]), /kunne ikke lagres/i);
  assert.equal(values.get('imagecreator_user_items_v1'), '[]');
  assert.equal(values.get('imagecreator_user_recipes_v1'), '[]');
  delete (globalThis as { localStorage?: Storage }).localStorage;
});
