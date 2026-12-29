import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { checkResult, readCheckReply } from '../server/checkResult';

const realFetch = globalThis.fetch;
const savedKey = process.env.FAL_KEY;
let calls: Array<{ url: string; body: Record<string, unknown> }> = [];
let reply: () => Response;
const image = 'data:image/jpeg;base64,AAAA';
const before = 'data:image/jpeg;base64,BBBB';
const wrong = { matches: false, problemNo: 'Brillene er fortsatt der.', fixNo: 'Fjern brillene helt.' };

beforeEach(() => {
  delete process.env.FAL_KEY;
  calls = [];
  reply = () => Response.json({ output: '```json\n' + JSON.stringify(wrong) + '\n```', usage: { cost: 0.0013 } });
  globalThis.fetch = (async (input: string, init?: RequestInit) => {
    calls.push({ url: String(input), body: JSON.parse(String(init?.body)) });
    return reply();
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
  if (savedKey !== undefined) process.env.FAL_KEY = savedKey;
});

test('sjekken får originalen først og svarer med feilen, rettelsen og prisen', async () => {
  const out = await checkResult({}, { prompt: 'fjern brillene', imageDataUrl: image, originalDataUrl: before, falKey: 'nøkkel' });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://fal.run/openrouter/router/vision');
  assert.deepEqual(calls[0].body.image_urls, [before, image]);
  assert.match(String(calls[0].body.prompt), /fjern brillene/);
  assert.equal(out.ok, true);
  assert.equal(out.problemNo, 'Brillene er fortsatt der.');
  assert.equal(out.fixNo, 'Fjern brillene helt.');
  assert.ok(out.costOre! >= 1 && out.costOre! <= 4);
});

test('uten nøkkel, tekst eller gyldig bilde blir ingenting sendt', async () => {
  const ok = { prompt: 'en elg', imageDataUrl: image, falKey: 'nøkkel' };
  for (const bad of [{ ...ok, falKey: '' }, { ...ok, prompt: ' ' }, { ...ok, imageDataUrl: 'https://et.sted/bilde.jpg' }]) {
    assert.deepEqual(await checkResult({}, bad), { ok: false });
  }
  assert.equal(calls.length, 0);
});

test('en tjeneste som svikter gir ikke en falsk advarsel', async () => {
  reply = () => new Response('nede', { status: 503 });
  assert.deepEqual(await checkResult({}, { prompt: 'en elg', imageDataUrl: image, falKey: 'nøkkel' }), { ok: false });
  reply = () => Response.json({ output: 'Fint bilde!', usage: { cost: 0.001 } });
  const unreadable = await checkResult({}, { prompt: 'en elg', imageDataUrl: image, falKey: 'nøkkel' });
  assert.equal(unreadable.problemNo, undefined);
  assert.ok(unreadable.costOre! > 0);
});

test('bare et tydelig nei blir en advarsel', () => {
  assert.deepEqual(readCheckReply('{"matches": true, "problemNo": "Litt mørkt"}'), { problemNo: '', fixNo: '' });
  assert.equal(readCheckReply('{"matches": false, "problemNo": ""}'), null);
  assert.equal(readCheckReply('{"problemNo": "Noe"}'), null);
});
