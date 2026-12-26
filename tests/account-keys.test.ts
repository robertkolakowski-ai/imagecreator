import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { isSavedKey } from '../agents/accountKeys';
import { decryptKey, encryptKey, handleAccountKeys, withAccountKeys } from '../server/accountKeys';
import { applyAccountKeys, changedKeys, keysToUpload } from '../src/services/accountKeys';
import type { ProviderApiKeys } from '../src/types/studio';

const FAL = 'key-id-123:very-secret-value-9876';
const cipherKey = Buffer.alloc(32, 7);
const headersFor = (sub: string) => ({
  authorization: `Bearer x.${Buffer.from(JSON.stringify({ sub })).toString('base64url')}.y`,
});

type Row = { user_id: string; provider: string; ciphertext: string; hint: string };
let rows: Row[] = [];
let down = false;
const realFetch = globalThis.fetch;
const env = ['API_KEY_ENCRYPTION_SECRET', 'VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'] as const;
const savedEnv = env.map((name) => process.env[name]);

beforeEach(() => {
  rows = [];
  down = false;
  process.env.API_KEY_ENCRYPTION_SECRET = 's'.repeat(40);
  process.env.VITE_SUPABASE_URL = 'https://db.example';
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'public';
  // Etterligner databasen: hver bruker ser og endrer bare sine egne rader.
  globalThis.fetch = (async (input: string, init: RequestInit) => {
    if (down) throw new Error('nede');
    const auth = (init.headers as Record<string, string>).Authorization;
    const { sub } = JSON.parse(Buffer.from(auth.split('.')[1], 'base64url').toString()) as { sub: string };
    const listed = /provider=in\.\(([^)]*)\)/.exec(input)?.[1].split(',');
    const mine = (r: Row) => r.user_id === sub && (!listed || listed.includes(r.provider));
    if (init.method === 'POST') {
      for (const row of JSON.parse(String(init.body)) as Row[]) {
        rows = [...rows.filter((r) => r.user_id !== row.user_id || r.provider !== row.provider), row];
      }
      return new Response(null, { status: 201 });
    }
    if (init.method === 'DELETE') {
      rows = rows.filter((r) => !mine(r));
      return new Response(null, { status: 204 });
    }
    return Response.json(rows.filter(mine));
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
  env.forEach((name, i) => {
    if (savedEnv[i] === undefined) delete process.env[name];
    else process.env[name] = savedEnv[i];
  });
});

test('kryptert nøkkel kan bare låses opp for samme bruker og leverandør', () => {
  const stored = encryptKey(cipherKey, 'u1', 'falKey', FAL);
  assert.ok(!stored.includes(FAL));
  assert.equal(decryptKey(cipherKey, 'u1', 'falKey', stored), FAL);
  assert.throws(() => decryptKey(cipherKey, 'u2', 'falKey', stored));
  assert.throws(() => decryptKey(cipherKey, 'u1', 'openaiKey', stored));
  assert.throws(() => decryptKey(Buffer.alloc(32, 8), 'u1', 'falKey', stored));
});

test('nøkkelen lagres kryptert, sendes aldri tilbake og brukes av serveren', async () => {
  const reply = await handleAccountKeys('POST', headersFor('u1'), { keys: { falKey: ` ${FAL} ` } });
  assert.deepEqual(reply.body, { ok: true, keys: { falKey: 'konto:9876' } });
  assert.ok(!JSON.stringify(rows).includes('secret'));

  const mark = reply.body.keys!.falKey!;
  const top = await withAccountKeys(headersFor('u1'), { falKey: mark, task: 'repair' });
  assert.deepEqual(top, { falKey: FAL, task: 'repair' });
  const nested = await withAccountKeys(headersFor('u1'), { apiKeys: { falKey: mark, hfToken: 'hf_x' } });
  assert.deepEqual(nested, { apiKeys: { falKey: FAL, hfToken: 'hf_x' } });

  const other = await withAccountKeys(headersFor('u2'), { falKey: mark });
  assert.deepEqual(other, { falKey: '' });
});

test('tom verdi sletter, og et merke lagres aldri som nøkkel', async () => {
  await handleAccountKeys('POST', headersFor('u1'), { keys: { falKey: FAL, openaiKey: 'sk-1234567890ab' } });
  const reply = await handleAccountKeys('POST', headersFor('u1'), { keys: { falKey: 'konto:9876', openaiKey: '' } });
  assert.deepEqual(reply.body.keys, { falKey: 'konto:9876' });
  assert.equal(rows.length, 1);
});

test('uten innlogging, oppsett eller kontakt feiler det tydelig', async () => {
  assert.equal((await handleAccountKeys('GET', {}, {})).status, 401);
  await assert.rejects(withAccountKeys({}, { falKey: 'konto:9876' }), /Fikk ikke hentet nøkkelen/);
  down = true;
  assert.equal((await handleAccountKeys('GET', headersFor('u1'), {})).status, 502);
  delete process.env.API_KEY_ENCRYPTION_SECRET;
  assert.equal((await handleAccountKeys('GET', headersFor('u1'), {})).status, 503);
  const plain = { falKey: FAL };
  assert.equal(await withAccountKeys({}, plain), plain);
});

const keys = (over: Partial<ProviderApiKeys> = {}): ProviderApiKeys => ({
  activeProvider: 'builtin_free', falKey: '', hfToken: '', togetherKey: '', openaiKey: '', geminiKey: '', ...over,
});

test('nøkler i nettleseren flyttes til kontoen uten å overskrive en nyere der', () => {
  const local = keys({ falKey: FAL, hfToken: 'hf_x' });
  assert.deepEqual(keysToUpload(local, {}, []), { falKey: FAL });
  assert.deepEqual(keysToUpload(local, { falKey: 'konto:1111' }, []), {});
  assert.deepEqual(keysToUpload(local, { falKey: 'konto:1111' }, ['falKey']), { falKey: FAL });

  const after = applyAccountKeys(local, { falKey: 'konto:9876' }, local);
  assert.ok(isSavedKey(after.falKey));
  assert.equal(after.hfToken, 'hf_x');
  assert.equal(applyAccountKeys(keys({ falKey: 'ny' }), { falKey: 'konto:9876' }, local).falKey, 'ny');
  assert.equal(applyAccountKeys(keys(), { falKey: 'konto:9876' }, keys()).activeProvider, 'fal');
});

test('bare endrede nøkler sendes når brukeren lagrer', () => {
  const before = keys({ falKey: 'konto:9876', openaiKey: 'konto:2222' });
  assert.deepEqual(changedKeys(before, before), {});
  assert.deepEqual(changedKeys(before, { ...before, falKey: 'ny', openaiKey: '' }), { falKey: 'ny', openaiKey: '' });
});
