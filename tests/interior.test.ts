import test from 'node:test';
import assert from 'node:assert/strict';
import { buildInteriorBrief, EMPTY_INTERIOR_CHOICES } from '../src/services/interiorBrief';
import { restoreStudioForm } from '../src/services/restoreStudioForm';
import type { StudioFormState } from '../src/components/StudioView';
import type { StudioImageItem } from '../src/types/studio';

test('briefen inneholder bare valgte felt og kan nullstilles', () => {
  assert.equal(buildInteriorBrief(EMPTY_INTERIOR_CHOICES), '');
  const choices = { ...EMPTY_INTERIOR_CHOICES, room: 'Stue', light: 'Mykt dagslys' };
  assert.equal(buildInteriorBrief(choices), 'Interiørfoto. Romtype: Stue. Lys: Mykt dagslys.');
  assert.doesNotMatch(buildInteriorBrief({ ...choices, light: 'Blåtime' }), /dagslys/);
});

test('gjenbruk gjenoppretter innstillinger og fjerner gammel referanse', () => {
  const previous = { referenceImageDataUrl: 'old', creativity: 4 } as StudioFormState;
  const item = {
    promptNo: 'Stue',
    genre: 'architecture',
    qualityTier: 'free',
    aspectRatio: '16:9',
    lens: 'auto',
    lighting: 'auto',
    seed: 42,
    generationSettings: {
      negativePrompt: 'rot',
      specialistModel: 'auto',
      magicPrompt: false,
      creativity: 6,
      batchCount: 2,
      seedLocked: true,
      hasReferenceImage: false,
    },
  } as StudioImageItem;
  const restored = restoreStudioForm(previous, item);
  assert.equal(restored.prompt, 'Stue');
  assert.equal(restored.negativePrompt, 'rot');
  assert.equal(restored.creativity, 6);
  assert.equal(restored.batchCount, 2);
  assert.equal(restored.seedLocked, true);
  assert.equal(restored.seedValue, 42);
  assert.equal(restored.referenceImageDataUrl, null);
  assert.equal(
    restoreStudioForm(previous, {
      ...item,
      compareBeforeUrl: 'reference',
      generationSettings: { ...item.generationSettings!, hasReferenceImage: true },
    }).referenceImageDataUrl,
    'reference'
  );
});
