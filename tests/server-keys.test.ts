import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { describeServerKeys, mayUseServerKeys } from '../server/auth';
import { executePhotoRestore } from '../server/photoRestore';
import generate from '../server/vercel/generate';
import type { NodeReq, NodeRes } from '../server/vercel/httpUtil';

const NAMES = [
  'VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY', 'STUDIO_ACCESS_CODE',
  'FAL_KEY', 'HF_TOKEN', 'TOGETHER_API_KEY', 'OPENAI_API_KEY', 'GEMINI_API_KEY', 'HORDE_API_KEY',
] as const;
const savedEnv = NAMES.map((name) => process.env[name]);
const realFetch = globalThis.fetch;
const APPROVED = { authorization: 'Bearer godkjent' };
const WAITING = { authorization: 'Bearer venter' };

let approvalCalls = 0;
let paidWith: string[] = [];
let accountDown = false;

beforeEach(() => {
  for (const name of NAMES) delete process.env[name];
  process.env.VITE_SUPABASE_URL = 'https://db.example/';
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'public';
  process.env.FAL_KEY = 'eierens-nøkkel';
  approvalCalls = 0;
  paidWith = [];
  accountDown = false;
  globalThis.fetch = (async (input: string, init: RequestInit = {}) => {
    const headers = init.headers as Record<string, string>;
    if (String(input) === 'https://db.example/rest/v1/rpc/is_approved_member') {
      approvalCalls++;
      if (accountDown) throw new Error('nede');
      if (headers.Authorization === APPROVED.authorization) return Response.json(true);
      if (headers.Authorization === WAITING.authorization) return Response.json(false);
      return Response.json({ message: 'JWT invalid' }, { status: 401 });
    }
    if (String(input).includes('fal.run')) paidWith.push(headers.Authorization);
    return Response.json({ detail: 'stoppet i testen' }, { status: 500 });
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
  NAMES.forEach((name, i) => {
    if (savedEnv[i] === undefined) delete process.env[name];
    else process.env[name] = savedEnv[i];
  });
});

test('bare innloggede som er godkjent, får bruke serverens nøkler', async () => {
  assert.equal(await mayUseServerKeys(APPROVED), true);
  assert.equal(await mayUseServerKeys(WAITING), false);
  assert.equal(await mayUseServerKeys({ authorization: 'Bearer forfalsket' }), false);
  assert.equal(await mayUseServerKeys({}), false);
  accountDown = true;
  assert.equal(await mayUseServerKeys(APPROVED), false);
});

test('riktig kode åpner nøklene uten konto, og feil kode gjør det ikke', async () => {
  process.env.STUDIO_ACCESS_CODE = 'sommer';
  assert.equal(await mayUseServerKeys({}, ' sommer '), true);
  assert.equal(approvalCalls, 0);
  assert.equal(await mayUseServerKeys({}, 'vinter'), false);
  assert.equal(await mayUseServerKeys({}, ['sommer']), false);
  assert.equal(await mayUseServerKeys(APPROVED, 'vinter'), true);
});

test('uten innlogging satt opp gjelder bare koden', async () => {
  delete process.env.VITE_SUPABASE_URL;
  assert.equal(await mayUseServerKeys({}), true);
  process.env.STUDIO_ACCESS_CODE = 'sommer';
  assert.equal(await mayUseServerKeys({}), false);
  assert.equal(await mayUseServerKeys(APPROVED), false);
  assert.equal(await mayUseServerKeys({}, 'sommer'), true);
});

test('kontoen spørres ikke når serveren ikke har noen nøkler', async () => {
  delete process.env.FAL_KEY;
  assert.equal(await mayUseServerKeys(APPROVED), false);
  assert.equal(approvalCalls, 0);
});

test('hvilke nøkler serveren har, vises bare til godkjente', async () => {
  assert.equal((await describeServerKeys(APPROVED)).serverKeysConfigured.fal, true);
  const guest = await describeServerKeys({});
  assert.equal(guest.serverKeysConfigured.fal, false);
  // Uten kode på serveren skal ikke gjester bli bedt om en kode som ikke finnes.
  assert.deepEqual([guest.pinProtected, guest.pinAuthorized], [false, true]);
});

async function postGenerate(headers: Record<string, string>, extra: object = {}) {
  let reply = '';
  const req = {
    method: 'POST',
    headers,
    body: { masterPrompt: 'a cabin', imageModel: 'flux3', qualityTier: 'studio', ...extra },
  } as unknown as NodeReq;
  const res = { setHeader() {}, end(text: string) { reply = text; }, statusCode: 0 } as unknown as NodeRes;
  await generate(req, res);
  return JSON.parse(reply) as { ok: boolean; errorMessage?: string };
}

test('en betalt modell bruker eierens nøkkel bare for godkjente', async () => {
  const guest = await postGenerate({}, { useServerKeys: true });
  assert.match(guest.errorMessage ?? '', /trenger en nøkkel/);
  assert.deepEqual(paidWith, []);

  await postGenerate(APPROVED);
  assert.deepEqual([...new Set(paidWith)], ['Key eierens-nøkkel']);
});

test('uten beskjed fra ruten er serverens nøkler stengt', async () => {
  const out = await executePhotoRestore({ imageDataUrl: 'data:image/jpeg;base64,AA==', task: 'repair', seed: 1 });
  assert.deepEqual(out, { ok: false, useFreeModels: true });
});
