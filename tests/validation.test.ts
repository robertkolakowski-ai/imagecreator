import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLOWED_MODEL_IDS,
  MAX_PROMPT_CHARS,
  validateCriticBody,
  validateGenerateBody,
  validatePlanBody,
  validateRemoveBgBody,
  validateVideoBody,
} from '../server/validation';

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const validGenerate = () => ({
  masterPrompt: 'a red sports car on Trollstigen',
  negativePrompt: 'blurry',
  width: 1344,
  height: 768,
  seed: 123456,
  qualityTier: 'studio_hd',
  selectedModelId: 'fal-ai/flux-pro/v1.1',
  referenceImageDataUrl: null,
  activeProvider: 'fal',
  accessPin: 'abc',
  apiKeys: { falKey: 'k', hfToken: '', togetherKey: '', openaiKey: '', geminiKey: '' },
});

test('gyldig generate-forespørsel (slik frontend sender) passerer', () => {
  assert.equal(validateGenerateBody(validGenerate()), null);
  assert.equal(validateGenerateBody({ ...validGenerate(), referenceImageDataUrl: PNG }), null);
  assert.equal(validateGenerateBody({ masterPrompt: 'x' }), null);
});

test('generate: ikke-objekt, for lang prompt og feil typer gir norsk feilmelding', () => {
  assert.match(validateGenerateBody(null) || '', /JSON-objekt/);
  assert.match(validateGenerateBody([]) || '', /JSON-objekt/);
  assert.match(
    validateGenerateBody({ ...validGenerate(), masterPrompt: 'x'.repeat(MAX_PROMPT_CHARS + 1) }) ||
      '',
    /for lang/
  );
  assert.match(validateGenerateBody({ ...validGenerate(), masterPrompt: 42 }) || '', /tekst/);
  assert.match(validateGenerateBody({ ...validGenerate(), apiKeys: 'x' }) || '', /objekt/);
  assert.match(
    validateGenerateBody({ ...validGenerate(), apiKeys: { falKey: 'k'.repeat(501) } }) || '',
    /for lang/
  );
  assert.match(
    validateGenerateBody({ ...validGenerate(), accessPin: 'p'.repeat(201) }) || '',
    /for lang/
  );
});

test('generate: bredde/høyde klemmes til 256–4096 og totalt pikseltak', () => {
  assert.ok(validateGenerateBody({ ...validGenerate(), width: 100 }));
  assert.ok(validateGenerateBody({ ...validGenerate(), height: 5000 }));
  assert.ok(validateGenerateBody({ ...validGenerate(), width: 'bred' }));
  assert.ok(validateGenerateBody({ ...validGenerate(), width: 4096, height: 4096 }));
  assert.equal(validateGenerateBody({ ...validGenerate(), width: 4096, height: 2048 }), null);
  assert.equal(validateGenerateBody({ ...validGenerate(), width: 256, height: 256 }), null);
});

test('generate: enum-verdier og seed', () => {
  assert.ok(validateGenerateBody({ ...validGenerate(), qualityTier: 'ultra' }));
  assert.ok(validateGenerateBody({ ...validGenerate(), activeProvider: 'evil' }));
  assert.ok(validateGenerateBody({ ...validGenerate(), selectedModelId: 'fal-ai/skummel-modell' }));
  assert.ok(validateGenerateBody({ ...validGenerate(), seed: 'abc' }));
  assert.equal(validateGenerateBody({ ...validGenerate(), seed: '42' }), null);
  for (const id of ALLOWED_MODEL_IDS) {
    assert.equal(validateGenerateBody({ ...validGenerate(), selectedModelId: id }), null, id);
  }
});

test('generate: referansebilde må være data:image/(png|jpeg|webp);base64 under størrelsestaket', () => {
  assert.match(
    validateGenerateBody({
      ...validGenerate(),
      referenceImageDataUrl: 'https://evil.example/x.png',
    }) || '',
    /Eksterne URL-er/
  );
  assert.ok(
    validateGenerateBody({ ...validGenerate(), referenceImageDataUrl: 'http://127.0.0.1/x.png' })
  );
  assert.ok(
    validateGenerateBody({
      ...validGenerate(),
      referenceImageDataUrl: 'data:image/svg+xml;base64,AAAA',
    })
  );
  assert.ok(
    validateGenerateBody({
      ...validGenerate(),
      referenceImageDataUrl: 'data:text/html;base64,AAAA',
    })
  );
  assert.equal(
    validateGenerateBody({
      ...validGenerate(),
      referenceImageDataUrl: 'data:image/jpeg;base64,/9j/4AAQ',
    }),
    null
  );
  const huge = 'data:image/png;base64,' + 'A'.repeat(12_000_001);
  assert.match(
    validateGenerateBody({ ...validGenerate(), referenceImageDataUrl: huge }) || '',
    /for stort/
  );
});

test('plan: gyldig og ugyldige felt', () => {
  const ok = {
    prompt: 'En rød bil',
    genre: 'photorealism',
    qualityTier: 'free',
    aspectRatio: '16:9',
    lens: 'auto',
    lighting: 'auto',
    magicPrompt: true,
    seed: null,
    creativity: 4.5,
    batchCount: 1,
    preferredProvider: 'builtin_free',
    specialistModel: 'auto',
    hasReferenceImage: false,
    accessPin: '',
    apiKeys: { openaiKey: '', geminiKey: '' },
  };
  assert.equal(validatePlanBody(ok), null);
  assert.ok(validatePlanBody({ ...ok, genre: 'xxx' }));
  assert.ok(validatePlanBody({ ...ok, aspectRatio: '5:4' }));
  assert.ok(validatePlanBody({ ...ok, lens: 'fisheye' }));
  assert.ok(validatePlanBody({ ...ok, lighting: 'neon' }));
  assert.ok(validatePlanBody({ ...ok, specialistModel: 'x' }));
  assert.match(validatePlanBody({ ...ok, batchCount: 5 }) || '', /mellom 1 og 4/);
  assert.match(validatePlanBody({ ...ok, batchCount: 0.5 }) || '', /mellom|heltall/);
  assert.ok(validatePlanBody({ ...ok, batchCount: 2.5 }));
  assert.ok(validatePlanBody({ ...ok, prompt: 'y'.repeat(MAX_PROMPT_CHARS + 1) }));
  assert.ok(validatePlanBody({ ...ok, userPriorityInstruction: 'y'.repeat(MAX_PROMPT_CHARS + 1) }));
  assert.ok(validatePlanBody({ ...ok, magicPrompt: 'ja' }));
});

test('video, remove-bg og critic: bilde-dataURL og felt', () => {
  const video = {
    imageDataUrl: PNG,
    motionPrompt: 'zoom',
    engine: 'kling_fal',
    falKey: '',
    hfToken: '',
    accessPin: '',
  };
  assert.equal(validateVideoBody(video), null);
  assert.ok(validateVideoBody({ ...video, engine: 'sora' }));
  assert.ok(validateVideoBody({ ...video, imageDataUrl: 'https://x.test/a.png' }));
  assert.match(validateVideoBody({ ...video, imageDataUrl: '' }) || '', /mangler/);
  assert.ok(validateVideoBody({ ...video, motionPrompt: 'z'.repeat(MAX_PROMPT_CHARS + 1) }));

  assert.equal(validateRemoveBgBody({ imageDataUrl: PNG, falKey: 'k' }), null);
  assert.ok(validateRemoveBgBody({ imageDataUrl: 'javascript:alert(1)' }));
  assert.ok(validateRemoveBgBody({ falKey: 'k' }));

  const critic = {
    imageDataUrl: PNG,
    originalPrompt: 'bil',
    genre: 'portrait',
    geminiKey: '',
    openaiKey: '',
  };
  assert.equal(validateCriticBody(critic), null);
  assert.ok(validateCriticBody({ ...critic, genre: 'annet' }));
  assert.ok(validateCriticBody({ ...critic, geminiKey: 'g'.repeat(501) }));
});
