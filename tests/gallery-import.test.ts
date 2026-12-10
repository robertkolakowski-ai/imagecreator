import test from 'node:test';
import assert from 'node:assert/strict';
import { parseImportedStudioLibraryJson } from '../src/services/storageDb';
import { SHOWCASE_PRESETS } from '../src/data/presets';

const file = (value: unknown) => ({ text: async () => JSON.stringify(value) }) as File;

test('galleriimport godtar intakt bibliotek og avviser ufullstendige poster atomisk', async () => {
  assert.deepEqual(await parseImportedStudioLibraryJson(file({ items: [SHOWCASE_PRESETS[0]] })), [SHOWCASE_PRESETS[0]]);
  await assert.rejects(parseImportedStudioLibraryJson(file({ items: [SHOWCASE_PRESETS[0], { id: 'bad', imageUrl: 'x' }] })), /ufullstendige/);
  await assert.rejects(parseImportedStudioLibraryJson(file({ items: 'not a list' })), /gyldig bildebibliotek/);
  await assert.rejects(parseImportedStudioLibraryJson({ text: async () => '{' } as File), /gyldig JSON/);
  await assert.rejects(parseImportedStudioLibraryJson(file({ items: [SHOWCASE_PRESETS[0], SHOWCASE_PRESETS[0]] })), /like ID-er/);
  await assert.rejects(parseImportedStudioLibraryJson(file({ items: [{ ...SHOWCASE_PRESETS[0], genre: '__proto__' }] })), /ufullstendige/);
});
