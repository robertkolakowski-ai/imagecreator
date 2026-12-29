import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { detectPromptLanguage } from '../agents/studio-graph/dictionary';
import { planStudioRequest, type PlanRequestPayload } from '../server/planStudio';
import { executeImageToVideo } from '../server/studioTools';

const realFetch = globalThis.fetch;
let calls: Array<{ url: string; body: Record<string, unknown> }> = [];
let falReply: () => Response;

const directive = 'Change the woman in the photo to a blonde woman, keep her clothes';
const reply = (output: string) => Response.json({ output, usage: { cost: 0.001 } });

beforeEach(() => {
  calls = [];
  falReply = () => reply('```json\n' + JSON.stringify({ understoodSummaryNo: 'Bytter til en blondine', englishVisualDirective: directive }) + '\n```');
  globalThis.fetch = (async (input: string, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : {} });
    if (url === 'https://fal.run/openrouter/router') return falReply();
    if (url.startsWith('https://translate.googleapis.com')) return Response.json([[['plain translation']]]);
    return new Response('nei', { status: 500 });
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const text = 'bytt hun til en blondeine men behold Ikærne';
const plan = (over: Partial<PlanRequestPayload>) =>
  planStudioRequest({}, { prompt: text, hasReferenceImage: true, apiKeys: { falKey: 'nøkkel' }, ...over });
const askedFal = () => calls.filter((c) => c.url.includes('openrouter'));

test('norsk uten æøå blir ikke tatt for å være engelsk', () => {
  for (const no of ['to katter', 'gjor haret blondt', 'hus ved vann', 'gi hun krone']) assert.equal(detectPromptLanguage(no), 'no', no);
  for (const en of ['A red car', 'woman in a red dress']) assert.equal(detectPromptLanguage(en), 'en', en);
});

test('betalte bilder får teksten tolket av språkmodellen, med skrivefeilene i behold', async () => {
  const result = await plan({ imageModel: 'nano_banana' });
  assert.equal(askedFal().length, 1);
  assert.ok(String(askedFal()[0].body.prompt).includes(text));
  assert.ok(result.masterPrompt.startsWith(directive));
  assert.ok(!result.masterPrompt.includes('blondeine'));
  assert.equal(result.parsedIntent?.understoodSummaryNo, 'Bytter til en blondine');
  assert.ok(result.parsedIntent?.costOre === 1);
});

test('gratis bilder bruker aldri nøkkelen', async () => {
  const result = await plan({ imageModel: 'flux_free' });
  await plan({ qualityTier: 'free' });
  assert.equal(askedFal().length, 0);
  assert.ok(result.masterPrompt.includes('plain translation'));
});

test('svikter språkmodellen, får modeller som kan norsk også den norske teksten', async () => {
  falReply = () => new Response('nede', { status: 503 });
  assert.ok((await plan({ imageModel: 'nano_banana' })).masterPrompt.includes(text));
  const flux = await plan({ imageModel: 'flux3' });
  assert.ok(!flux.masterPrompt.includes(text));
  assert.ok(flux.masterPrompt.includes('plain translation'));
});

test('betalt video får også teksten tolket, og prisen er med', async () => {
  falReply = () => reply('The camera moves slowly closer');
  const wasFetch = globalThis.fetch;
  globalThis.fetch = (async (input: string, init?: RequestInit) =>
    String(input).includes('ltx-video')
      ? (calls.push({ url: String(input), body: JSON.parse(String(init?.body)) }), Response.json({ video: { url: 'https://x/v.mp4' } }))
      : wasFetch(input, init)) as typeof fetch;
  const out = await executeImageToVideo({ imageDataUrl: 'data:,', motionPrompt: 'kamera kjorer sakte nermere', engine: 'ltx_fal', falKey: 'nøkkel' });
  assert.equal(calls.at(-1)?.body.prompt, 'The camera moves slowly closer');
  assert.equal(out.costNok, 0.21);
});

test('elg blir moose, ikke elk, i både språkmodellen og oversetteren', async () => {
  falReply = () => reply(JSON.stringify({ understoodSummaryNo: 'Tegner en elg', englishVisualDirective: 'Pencil drawing of an elk in the forest' }));
  const prompt = 'Blyanttegning av en elg i skogen';
  assert.match((await plan({ prompt, hasReferenceImage: false, imageModel: 'nano_banana' })).masterPrompt, /^Pencil drawing of a moose/);
  assert.match(String(askedFal()[0].body.system_prompt), /"elg" = moose/);
  const { translateNorwegianSubjectServer } = await import('../server/translate');
  globalThis.fetch = (async () => Response.json([[['An elk by the water']]])) as typeof fetch;
  assert.equal(await translateNorwegianSubjectServer('En elg ved vannet'), 'A moose by the water');
  assert.equal(await translateNorwegianSubjectServer('En elghund ved vannet'), 'An elk by the water');
});
