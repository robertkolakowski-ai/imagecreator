import assert from 'node:assert/strict';
import fs from 'node:fs';
import { afterEach, test } from 'node:test';
import { isPinCorrect } from '../server/auth';
import { createWindowLimiter, getClientIp, guardPost } from '../server/rateLimit';
import { buildCsp, CSP_HEADER, securityHeaders } from '../server/securityHeaders';
import { MAX_IMAGE_CHARS, MAX_TEXT_CHARS, validateRequestBody } from '../server/validation';
import generate from '../server/vercel/generate';
import type { NodeReq, NodeRes } from '../server/vercel/httpUtil';

const NAMES = ['STUDIO_ACCESS_CODE', 'VERCEL', 'TRUST_PROXY', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'] as const;
const saved = NAMES.map((name) => process.env[name]);
for (const name of NAMES) delete process.env[name];

afterEach(() => {
  NAMES.forEach((name, i) => {
    if (saved[i] === undefined) delete process.env[name];
    else process.env[name] = saved[i];
  });
  for (const name of NAMES) delete process.env[name];
});

test('koden sammenlignes riktig, også når lengden er ulik', () => {
  process.env.STUDIO_ACCESS_CODE = ' hemmelig ';
  assert.equal(isPinCorrect('hemmelig'), true);
  assert.equal(isPinCorrect('hemmeli'), false);
  assert.equal(isPinCorrect('hemmelig-og-mye-lengre'), false);
  assert.equal(isPinCorrect(undefined), false);
  delete process.env.STUDIO_ACCESS_CODE;
  assert.equal(isPinCorrect(''), false);
});

test('vinduet stopper etter grensen og åpner igjen når tiden er gått', () => {
  const limiter = createWindowLimiter({ max: 2, windowMs: 1000 });
  assert.equal(limiter.hit('a', 0).ok, true);
  assert.equal(limiter.hit('a', 10).ok, true);
  assert.deepEqual(limiter.hit('a', 20), { ok: false, retryAfterSec: 1 });
  assert.equal(limiter.hit('b', 20).ok, true);
  assert.equal(limiter.hit('a', 1001).ok, true);
});

test('X-Forwarded-For brukes bare når en proxy vi stoler på har satt den', () => {
  const headers = { 'x-forwarded-for': '6.6.6.6, 2.2.2.2', 'x-real-ip': '3.3.3.3' };
  assert.equal(getClientIp(headers, '1.1.1.1'), '1.1.1.1');
  process.env.TRUST_PROXY = 'true';
  assert.equal(getClientIp(headers, '1.1.1.1'), '2.2.2.2');
  delete process.env.TRUST_PROXY;
  process.env.VERCEL = '1';
  assert.equal(getClientIp(headers, '1.1.1.1'), '3.3.3.3');
});

test('for mange kall fra samme adresse gir 429 med ventetid', async () => {
  let last = await guardPost({}, 'mange-kall', {});
  for (let i = 0; i < 80 && !last; i++) last = await guardPost({}, 'mange-kall', {});
  assert.equal(last?.status, 429);
  assert.ok((last?.retryAfterSec ?? 0) > 0);
  assert.equal(last?.body.code, 'rate_limited');
  assert.equal(last?.body.allowBrowserFallback, false);
  assert.equal(await guardPost({}, 'en-annen-adresse', {}), null);
});

test('mange feil koder stenger adressen, også for riktig kode etterpå', async () => {
  process.env.STUDIO_ACCESS_CODE = 'riktig';
  for (let i = 0; i < 8; i++) assert.equal(await guardPost({}, 'gjetter', { accessPin: `feil${i}` }), null);
  const blocked = await guardPost({}, 'gjetter', { accessPin: 'riktig' });
  assert.equal(blocked?.status, 429);
  assert.equal(await guardPost({ 'x-studio-pin': 'riktig' }, 'eieren', {}), null);
});

test('kontrollen slipper vanlige forespørsler gjennom og stopper de urimelige', () => {
  assert.equal(validateRequestBody(undefined), null);
  assert.equal(
    validateRequestBody({
      masterPrompt: 'en katt', width: 1024, height: '768', seed: 5, imageModel: 'hva-som-helst',
      referenceImageDataUrl: `data:image/jpeg;base64,${'A'.repeat(MAX_TEXT_CHARS + 1)}`,
      apiKeys: { falKey: 'abc' }, catalogModel: { id: 'x', tags: ['a', 'b'] },
    }),
    null
  );
  assert.ok(validateRequestBody([]));
  assert.ok(validateRequestBody('tekst'));
  assert.ok(validateRequestBody({ masterPrompt: 'a'.repeat(MAX_TEXT_CHARS + 1) }));
  assert.ok(validateRequestBody({ imageDataUrl: 'a'.repeat(MAX_IMAGE_CHARS + 1) }));
  assert.ok(validateRequestBody({ width: 100000 }));
  assert.ok(validateRequestBody({ height: 'bred' }));
  assert.ok(validateRequestBody({ a: { b: { c: { d: { e: { f: 1 } } } } } }));
  assert.ok(validateRequestBody({ liste: Array.from({ length: 500 }, () => 1) }));
});

test('Vercel-funksjonen svarer 400 på ugyldig innhold før noe annet skjer', async () => {
  const sent: { status?: number; body?: string } = {};
  const res = {
    setHeader() {},
    end(body: string) {
      sent.status = (this as unknown as { statusCode: number }).statusCode;
      sent.body = body;
    },
  } as unknown as NodeRes;
  await generate({ method: 'POST', headers: {}, body: { width: 999999 } } as unknown as NodeReq, res);
  assert.equal(sent.status, 400);
  assert.equal(JSON.parse(sent.body!).code, 'validation');
});

test('hodene er de samme i vercel.json som på den lokale serveren', () => {
  const config = JSON.parse(fs.readFileSync('vercel.json', 'utf8')) as {
    headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
  };
  const entry = config.headers.find((h) => h.source === '/(.*)');
  assert.ok(entry);
  assert.deepEqual(Object.fromEntries(entry.headers.map((h) => [h.key, h.value])), securityHeaders({ production: true }));
});

test('innholdsreglene dekker tjenestene nettsiden bruker, og står i varslingsmodus', () => {
  const csp = buildCsp();
  assert.equal(CSP_HEADER, 'Content-Security-Policy-Report-Only');
  assert.match(csp, /script-src 'self'(;|$)/);
  for (const host of ['https://*.hf.space', 'wss://*.hf.space', 'https://aihorde.net', 'https://translate.googleapis.com', 'https://*.supabase.co']) {
    assert.ok(csp.includes(host), host);
  }
  assert.match(csp, /frame-ancestors 'none'/);
  const dev = securityHeaders();
  assert.equal(dev[CSP_HEADER], undefined);
  assert.equal(dev['Strict-Transport-Security'], undefined);
  assert.equal(dev['X-Content-Type-Options'], 'nosniff');
});
