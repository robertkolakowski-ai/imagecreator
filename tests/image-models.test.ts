import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { ASPECT_RATIOS } from '../agents/studio-graph/catalog';
import { executeStudioGraph } from '../agents/studio-graph/executeStudioGraph';
import {
  buildFalModelCall,
  getImageModelBlock,
  getImageModelCostOre,
  imageModelAdvice,
  IMAGE_MODELS,
  IMAGE_MODEL_ORDER,
  imageModelsFor,
  isPaidImageModel,
} from '../agents/studio-graph/imageModels';
import type { AspectRatioId, ImageModelId, StudioGenerationRequest } from '../agents/types';
import { executeServerImageSynthesis, ServerGenerateInput } from '../server/providers';

const PAID = IMAGE_MODEL_ORDER.filter(isPaidImageModel);
const PHOTO = 'data:image/jpeg;base64,AAAA';

function request(overrides: Partial<StudioGenerationRequest> = {}): StudioGenerationRequest {
  return {
    prompt: 'Et fjell ved en fjord',
    genre: 'photorealism',
    qualityTier: 'free',
    aspectRatio: '16:9',
    lens: 'auto',
    lighting: 'auto',
    magicPrompt: true,
    seed: 42,
    creativity: 4.5,
    batchCount: 1,
    ...overrides,
  };
}

function serverInput(overrides: Partial<ServerGenerateInput> = {}): ServerGenerateInput {
  return {
    masterPrompt: 'A mountain by a fjord',
    negativePrompt: '',
    width: 1344,
    height: 768,
    seed: 42,
    qualityTier: 'studio_hd',
    aspectRatio: '16:9',
    apiKeys: { falKey: 'test-key' },
    ...overrides,
  };
}

const realFetch = globalThis.fetch;
const savedEnv = { ...process.env };
let calls: Array<{ url: string; body: Record<string, unknown> | null }> = [];

function mockFetch(reply: (url: string) => Response) {
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), body: typeof init?.body === 'string' ? JSON.parse(init.body) : null });
    return reply(String(url));
  }) as typeof fetch;
}

const jpeg = (size = 2048) => {
  const buf = Buffer.alloc(size);
  buf.set([0xff, 0xd8, 0xff]);
  return new Response(buf, { headers: { 'content-type': 'image/jpeg' } });
};
const falOk = (extra = {}) => Response.json({ images: [{ url: 'https://cdn.test/a.jpg' }], ...extra });
const falCalls = () => calls.filter((c) => c.url.startsWith('https://fal.run/'));

beforeEach(() => {
  calls = [];
  for (const key of ['FAL_KEY', 'HF_TOKEN', 'TOGETHER_API_KEY', 'OPENAI_API_KEY', 'GEMINI_API_KEY', 'STUDIO_ACCESS_CODE']) {
    delete process.env[key];
  }
});
afterEach(() => {
  globalThis.fetch = realFetch;
  Object.assign(process.env, savedEnv);
});

test('hver betalte modell har pris, kilde, styrker og begrensninger', () => {
  for (const id of PAID) {
    const spec = IMAGE_MODELS[id];
    assert.ok(getImageModelCostOre(id) > 0, id);
    assert.ok(spec.bestFor.length && spec.weakerAt.length && spec.sources.length, id);
    assert.ok(spec.sources.every((s) => s.url.startsWith('https://')), id);
  }
  assert.equal(getImageModelCostOre('flux_free'), 0);
});

test('bildestørrelsene holder seg innenfor grensene til hver modell', () => {
  for (const aspect of Object.keys(ASPECT_RATIOS) as AspectRatioId[]) {
    const { width, height } = ASPECT_RATIOS[aspect];
    const size = (id: 'ideogram' | 'seedream' | 'gpt_image' | 'recraft', variant: string) =>
      buildFalModelCall(id, variant, { prompt: 'x', width, height, aspectRatio: aspect, seed: 1 }).body
        .image_size as { width: number; height: number };
    const area = (s: { width: number; height: number }) => s.width * s.height;

    const ideogram = size('ideogram', 'medium');
    assert.ok(ideogram.width % 32 === 0 && ideogram.height % 32 === 0 && area(ideogram) <= 2048 * 2048, aspect);
    const standard = area(size('seedream', 'standard'));
    assert.ok(standard >= 921_600 && standard <= 2_600_000, `${aspect} ${standard}`);
    const large = area(size('seedream', 'large'));
    assert.ok(large <= 4_600_000, `${aspect} ${large}`);
    const gpt = size('gpt_image', 'high');
    assert.ok(gpt.width % 16 === 0 && gpt.height % 16 === 0 && area(gpt) <= 2560 * 1440, aspect);
  }
});

test('eksplisitt valg går foran kvalitet, motiv og gammel spesialist', () => {
  const trace = executeStudioGraph(
    request({ imageModel: 'seedream', imageModelVariant: 'large', specialistModel: 'ideogram_text', prompt: 'Skilt med "ÅPENT"' })
  );
  assert.deepEqual(trace.catalogModel, { id: 'seedream', variantId: 'large' });
  assert.equal(trace.selectedModelLabel, 'Seedream 5.5');
  assert.equal(trace.selectedProvider, 'fal');
  assert.equal(trace.estimatedCostOre, 53);

  const free = executeStudioGraph(request({ imageModel: 'flux_free', qualityTier: 'master_4k' }));
  assert.equal(free.estimatedCostOre, 0);
  assert.equal(free.selectedProvider, 'builtin_free');
});

test('eldre oppskrifter: gratis forblir gratis, betalt bruker modellen som finnes nå', () => {
  const free = executeStudioGraph(request({ specialistModel: 'recraft_vector' }));
  assert.equal(free.catalogModel, undefined);
  assert.equal(free.estimatedCostOre, 0);

  const paid = executeStudioGraph(request({ specialistModel: 'imagen3', qualityTier: 'studio_hd' }));
  assert.equal(paid.catalogModel?.id, 'nano_banana');
});

test('velgeren sperrer modeller som ikke kan brukes', () => {
  const ctx = { hasFalKey: true, hasOwnPhoto: false };
  assert.equal(getImageModelBlock('flux3', ctx), null);
  assert.equal(getImageModelBlock('flux3', { ...ctx, hasFalKey: false }), 'needs_key');
  assert.equal(getImageModelBlock('flux_free', { ...ctx, hasFalKey: false }), null);
  assert.equal(getImageModelBlock('ideogram', { ...ctx, hasOwnPhoto: true }), 'no_own_photo');
  assert.equal(getImageModelBlock('kontext', ctx), 'needs_own_photo');
});

test('hver modell gir ett kall til riktig adresse', async () => {
  const endpoints: Partial<Record<ImageModelId, string>> = {
    flux3: 'blackforestlabs/flux-3/text-to-image',
    nano_banana: 'google/nano-banana-3',
    gpt_image: 'openai/gpt-image-2.6/flare/text-to-image',
    ideogram: 'ideogram/v4.6',
    recraft: 'fal-ai/recraft/v4.1/text-to-image',
    seedream: 'bytedance/seedream/v5.5/text-to-image',
    kontext: 'fal-ai/flux-pro/kontext',
  };
  mockFetch((url) => (url.startsWith('https://fal.run/') ? falOk() : jpeg()));
  for (const id of PAID) {
    calls = [];
    const out = await executeServerImageSynthesis(
      serverInput({ imageModel: id, referenceImageDataUrl: IMAGE_MODELS[id].requiresOwnPhoto ? PHOTO : null })
    );
    assert.equal(out.ok, true, id);
    assert.equal(out.providerUsed, IMAGE_MODELS[id].name);
    assert.equal(out.actualCostOre, getImageModelCostOre(id));
    assert.deepEqual(falCalls().map((c) => c.url), [`https://fal.run/${endpoints[id]}`]);
  }
});

test('eget bilde sendes til redigeringsutgaven', async () => {
  mockFetch((url) => (url.startsWith('https://fal.run/') ? falOk() : jpeg()));
  await executeServerImageSynthesis(serverInput({ imageModel: 'nano_banana', referenceImageDataUrl: PHOTO }));
  assert.equal(falCalls()[0].url, 'https://fal.run/google/nano-banana-3/edit');
  assert.deepEqual(falCalls()[0].body?.image_urls, [PHOTO]);
});

test('faktisk kostnad fra leverandøren brukes når den er oppgitt', async () => {
  mockFetch((url) => (url.startsWith('https://fal.run/') ? falOk({ usage: { cost: 0.0613 } }) : jpeg()));
  const out = await executeServerImageSynthesis(serverInput({ imageModel: 'nano_banana' }));
  assert.equal(out.actualCostOre, 61);
});

test('valgt modell som feiler, byttes ikke ut', async () => {
  const cases: Array<[number, unknown, RegExp]> = [
    [422, { detail: [{ type: 'content_policy_violation', msg: 'x' }] }, /innholdsfilter/],
    [403, { detail: 'User is locked. Reason: Exhausted balance.' }, /er tom/],
    [401, { detail: 'Invalid key' }, /nøkkelen/],
    [500, { detail: 'boom' }, /klarte ikke å lage bildet/],
  ];
  for (const [status, body, message] of cases) {
    calls = [];
    mockFetch(() => Response.json(body, { status }));
    const out = await executeServerImageSynthesis(serverInput({ imageModel: 'ideogram' }));
    assert.equal(out.ok, false);
    assert.equal(out.allowBrowserFallback, false);
    assert.equal(out.actualCostOre, 0);
    assert.match(out.errorMessage ?? '', message);
    assert.equal(calls.length, 1);
  }
});

test('uten nøkkel stoppes valget før noe sendes', async () => {
  mockFetch(() => jpeg());
  const out = await executeServerImageSynthesis(serverInput({ imageModel: 'flux3', apiKeys: {} }));
  assert.equal(out.ok, false);
  assert.match(out.errorMessage ?? '', /nøkkel fra fal\.ai/);
  assert.equal(calls.length, 0);
});

test('store bilder og bilder som ikke lar seg hente, sendes som lenke', async () => {
  mockFetch((url) => (url.startsWith('https://fal.run/') ? falOk() : jpeg(4_000_000)));
  const big = await executeServerImageSynthesis(serverInput({ imageModel: 'ideogram' }));
  assert.equal(big.imageUrl, 'https://cdn.test/a.jpg');

  mockFetch((url) => (url.startsWith('https://fal.run/') ? falOk() : new Response('nei', { status: 500 })));
  const missing = await executeServerImageSynthesis(serverInput({ imageModel: 'ideogram' }));
  assert.equal(missing.ok, true);
  assert.equal(missing.imageUrl, 'https://cdn.test/a.jpg');
});

test('gratis bruker aldri den betalte nøkkelen', async () => {
  mockFetch((url) => (url.includes('router.huggingface') || url.includes('api-inference') ? jpeg() : new Response('nei', { status: 500 })));
  const out = await executeServerImageSynthesis(
    serverInput({ qualityTier: 'free', activeProvider: 'fal', apiKeys: { falKey: 'test-key', hfToken: 'test' } })
  );
  assert.equal(out.ok, true);
  assert.equal(out.paidUsed, false);
  assert.equal(falCalls().length, 0);
});

test('OpenAI- og Google-nøkler brukes ikke til å lage bilder', async () => {
  mockFetch(() => jpeg());
  const input = serverInput({ apiKeys: { openaiKey: 'sk-test', geminiKey: 'AIza-test' } as ServerGenerateInput['apiKeys'] });
  const out = await executeServerImageSynthesis(input);
  assert.equal(out.ok, false);
  assert.match(out.errorMessage ?? '', /trenger en nøkkel/);
  assert.deepEqual(out.attempts, []);
});

test('automatisk faller tilbake til FLUX med riktig navn og pris', async () => {
  mockFetch((url) => {
    if (url.includes('ideogram')) return new Response('nei', { status: 500 });
    return url.startsWith('https://fal.run/') ? falOk() : jpeg();
  });
  const out = await executeServerImageSynthesis(
    serverInput({ catalogModel: { id: 'ideogram', variantId: 'medium' } })
  );
  assert.equal(out.ok, true);
  assert.match(out.providerUsed ?? '', /FLUX 1\.1/);
  assert.equal(out.actualCostOre, 38);
});

test('modellsteget viser bare modeller som passer til oppgaven', () => {
  const edit = imageModelsFor(true);
  assert.deepEqual(edit, ['flux_free', 'flux3', 'nano_banana', 'kontext']);
  const create = imageModelsFor(false);
  assert.ok(!create.includes('kontext'));
  assert.ok(create.includes('ideogram'));
});

test('hver modell har et kort råd, også når et bilde skal endres', () => {
  for (const id of ['auto', ...IMAGE_MODEL_ORDER] as const) {
    for (const editing of [false, true]) {
      const text = imageModelAdvice(id, editing);
      assert.ok(text.length > 20 && text.length <= 95, `${id}: ${text.length}`);
    }
  }
  assert.notEqual(imageModelAdvice('nano_banana', true), imageModelAdvice('nano_banana', false));
});
