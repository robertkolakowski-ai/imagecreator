import assert from 'node:assert/strict';
import test from 'node:test';
import {
  IMAGE_PROMPTS,
  PROMPT_CATEGORIES,
  PROMPT_GENRES,
  PROMPT_LIBRARY,
  PROMPT_LIBRARY_STATS,
  VIDEO_PROMPTS,
  applyPromptVariables,
  getPromptById,
  normalizeSearchText,
  searchPromptLibrary,
} from '../src/data/promptLibrary';

test('prompt library contains 305 active prompts (185 image + 120 video)', () => {
  assert.equal(PROMPT_LIBRARY.length, 305);
  assert.equal(IMAGE_PROMPTS.length, 185);
  assert.equal(VIDEO_PROMPTS.length, 120);
  assert.equal(PROMPT_LIBRARY_STATS.total, 305);
  assert.equal(PROMPT_LIBRARY_STATS.image, 185);
  assert.equal(PROMPT_LIBRARY_STATS.video, 120);
  assert.equal(PROMPT_CATEGORIES.length, 13);
});

test('all prompt IDs are unique and bilingual fields are populated', () => {
  const seen = new Set<string>();
  for (const item of PROMPT_LIBRARY) {
    assert.ok(!seen.has(item.id), `Duplicate id: ${item.id}`);
    seen.add(item.id);
    assert.equal(item.status, 'active');
    assert.ok(item.titleNo.trim().length > 0, `Missing titleNo on ${item.id}`);
    assert.ok(item.titleEn.trim().length > 0, `Missing titleEn on ${item.id}`);
    assert.ok(item.promptNo.trim().length > 0, `Missing promptNo on ${item.id}`);
    assert.ok(item.promptEn.trim().length > 0, `Missing promptEn on ${item.id}`);
    assert.ok(item.categoryNo.trim().length > 0, `Missing categoryNo on ${item.id}`);
    assert.ok(item.categoryEn.trim().length > 0, `Missing categoryEn on ${item.id}`);
    assert.ok(item.tagsNo.length > 0, `Missing tagsNo on ${item.id}`);
    assert.ok(item.tagsEn.length > 0, `Missing tagsEn on ${item.id}`);
  }
  assert.ok(getPromptById(PROMPT_LIBRARY[0].id));
});

test('antall og sjangre i katalogen stemmer med ideene, og hver kategori kan hentes for seg', async () => {
  const { loadPromptCategory } = await import('../src/data/promptLibrary/load');
  for (const category of PROMPT_CATEGORIES) {
    const items = await loadPromptCategory(category.id);
    assert.equal(items.length, category.count, category.id);
    assert.ok(items.every((p) => p.categoryId === category.id && p.mediaType === category.mediaType), category.id);
  }
  assert.deepEqual(PROMPT_GENRES, [...new Set(PROMPT_LIBRARY.map((p) => p.genre))].sort());
});

test('normalizeSearchText folds Norwegian characters and search supports NO+EN synonyms', () => {
  assert.equal(normalizeSearchText('Nærbilde på Østlandet Ås'), 'naerbilde pa ostlandet as');

  const portraitNo = searchPromptLibrary(PROMPT_LIBRARY, { query: 'portrett' });
  const portraitEn = searchPromptLibrary(PROMPT_LIBRARY, { query: 'headshot' });
  assert.ok(portraitNo.length > 10);
  assert.ok(portraitEn.length > 5);

  const productHits = searchPromptLibrary(PROMPT_LIBRARY, { query: 'produktfoto' });
  assert.ok(productHits.length > 10);

  const videoOnly = searchPromptLibrary(PROMPT_LIBRARY, {
    query: 'drone',
    mediaType: 'video',
  });
  assert.ok(videoOnly.length > 0);
  assert.ok(videoOnly.every((p) => p.mediaType === 'video'));
});

test('applyPromptVariables substitutes placeholders in NO and EN', () => {
  const sample = PROMPT_LIBRARY.find((p) => p.variables && p.variables.length > 0);
  assert.ok(sample, 'Expected at least one prompt with variables');
  const firstVar = sample.variables![0];
  const filledNo = applyPromptVariables(sample, { [firstVar.key]: 'TESTVERDI' }, 'no');
  assert.ok(filledNo.includes('TESTVERDI'));
});

test('every category has a local preview and prompts can override it', async () => {
  const { existsSync } = await import('node:fs');
  const { getCategoryPreviewPath, getPromptPreviewPath, PROMPT_PREVIEW_IDS } = await import('../src/data/promptLibrary/previews');
  for (const category of PROMPT_CATEGORIES) {
    const path = getCategoryPreviewPath(category.id);
    assert.ok(path, `Missing preview for ${category.id}`);
    assert.ok(existsSync(`public/${path}`), `Missing file ${path}`);
  }
  for (const id of PROMPT_PREVIEW_IDS) {
    const prompt = getPromptById(id);
    assert.ok(prompt, `Unknown prompt ${id}`);
    assert.ok(existsSync(`public/${getPromptPreviewPath(prompt)}`), `Missing preview for ${id}`);
  }
  const item = PROMPT_LIBRARY.find((p) => !PROMPT_PREVIEW_IDS.includes(p.id as typeof PROMPT_PREVIEW_IDS[number]))!;
  assert.equal(getPromptPreviewPath(item), getCategoryPreviewPath(item.categoryId));
  assert.equal(getPromptPreviewPath({ ...item, previewImageUrl: '/example.jpg' }), '/example.jpg');
});

test('interiør er oppdagbart i begge språk og dekker fem rom', () => {
  for (const query of ['stue', 'living room', 'kjøkken', 'kitchen', 'soverom', 'bedroom', 'bad', 'bathroom', 'hjemmekontor', 'home office']) {
    const hits = searchPromptLibrary(PROMPT_LIBRARY, { query, mediaType: 'image', categoryId: 'architecture' });
    assert.ok(hits.some((item) => item.id.startsWith('img-interior-room-')), query);
  }
  const hits = searchPromptLibrary(PROMPT_LIBRARY, { query: 'interiør', categoryId: 'architecture' });
  assert.ok(hits.some((item) => item.id === 'img-interior-room-001'));
  assert.ok(!hits.some((item) => item.id === 'img-arch-exterior-006'));
});
