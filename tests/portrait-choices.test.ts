import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseSemanticStudioIntent } from '../agents/studio-graph/intentParser';
import { buildPortraitPrompt, CLOTHES_CHOICES, noteOverrides } from '../src/services/portraitChoices';

const base = {
  hasPhoto: true,
  note: '',
  retouchFragments: [],
  clothesId: 'keep',
  customClothes: '',
  backgroundId: 'auto',
};
const english = (input: Parameters<typeof buildPortraitPrompt>[0]) => {
  const { prompt, priorityNote } = buildPortraitPrompt(input);
  return { prompt, intent: parseSemanticStudioIntent(prompt, priorityNote) };
};

test('valgte klær beholdes ikke når ett-trykks-knappen brukes', () => {
  const { prompt, intent } = english({ ...base, clothesId: 'suit', optimize: true });
  assert.match(prompt, /Bytt antrekk til en skreddersydd koksgrå dressjakke/);
  assert.equal(intent.retouchDirectives.keepOriginalClothes, false);
  assert.doesNotMatch(intent.englishVisualDirective, /existing attire|original clothing/);
});

test('hvert klesvalg når frem til bildemodellen', () => {
  for (const clothesId of CLOTHES_CHOICES.map((c) => c.id).filter((id) => id !== 'keep' && id !== 'custom')) {
    const { prompt, intent } = english({ ...base, clothesId, optimize: true });
    assert.match(prompt, /Bytt antrekk til/, clothesId);
    assert.equal(intent.retouchDirectives.keepOriginalClothes, false, clothesId);
  }
  const own = english({ ...base, clothesId: 'custom', customClothes: 'grønn vest', optimize: true });
  assert.match(own.prompt, /Bytt antrekk til grønn vest/);
  assert.equal(own.intent.retouchDirectives.keepOriginalClothes, false);
});

test('behold mine beholder klærne, også med ny bakgrunn', () => {
  const { prompt, intent } = english({ ...base, backgroundId: 'office', optimize: true });
  assert.doesNotMatch(prompt, /Bytt antrekk/);
  assert.equal(intent.retouchDirectives.keepOriginalClothes, true);
  assert.doesNotMatch(intent.englishVisualDirective, /slate-blue/);
});

test('brukerens egen tekst om klær går foran valget', () => {
  assert.equal(noteOverrides('ta på meg en rød kjole').clothes, true);
  assert.equal(noteOverrides('ikke bytt klær').clothes, true);
  assert.equal(noteOverrides('uten slips').clothes, false);
  const { prompt } = english({ ...base, note: 'ikke bytt klær', clothesId: 'suit' });
  assert.doesNotMatch(prompt, /Bytt antrekk/);
});

test('uten valg blir bildet klargjort for LinkedIn med klærne beholdt', () => {
  const { prompt, intent } = english(base);
  assert.match(prompt, /optimalt for linkedin/);
  assert.equal(intent.retouchDirectives.keepOriginalClothes, true);
});
