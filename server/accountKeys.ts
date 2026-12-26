import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import type { IncomingHttpHeaders } from 'http';
import { ACCOUNT_KEY_FIELDS, type AccountKeyField, type AccountKeys, isSavedKey, savedKeyMark } from '../agents/accountKeys';

type Row = { user_id: string; provider: AccountKeyField; ciphertext: string; hint: string };
type Reply = { status: number; body: { ok: boolean; keys?: AccountKeys; errorMessage?: string } };

const FETCH_FAILED = 'Fikk ikke hentet nøkkelen fra kontoen din. Last siden på nytt, og prøv igjen.';

function getConfig() {
  const secret = process.env.API_KEY_ENCRYPTION_SECRET?.trim();
  const url = process.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const publicKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!secret || secret.length < 32 || !url || !publicKey) return null;
  return { cipherKey: createHash('sha256').update(secret).digest(), url, publicKey };
}

/** Bruker og leverandør er bundet til chifferteksten, så den ikke kan flyttes til en annen rad. */
const aad = (userId: string, field: string) => Buffer.from(`${userId}:${field}`);

export function encryptKey(cipherKey: Buffer, userId: string, field: string, value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', cipherKey, iv).setAAD(aad(userId, field));
  const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return `v1.${Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64')}`;
}

export function decryptKey(cipherKey: Buffer, userId: string, field: string, stored: string): string {
  if (!stored.startsWith('v1.')) throw new Error('Ukjent format');
  const raw = Buffer.from(stored.slice(3), 'base64');
  const decipher = createDecipheriv('aes-256-gcm', cipherKey, raw.subarray(0, 12), { authTagLength: 16 })
    .setAAD(aad(userId, field))
    .setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
}

/** Bruker-ID fra innloggingen. Databasen kontrollerer signaturen når raden leses eller skrives. */
function userIdFrom(authorization: string): string | null {
  try {
    const payload = JSON.parse(Buffer.from(authorization.split('.')[1], 'base64url').toString('utf8')) as { sub?: unknown };
    return typeof payload.sub === 'string' ? payload.sub : null;
  } catch {
    return null;
  }
}

async function table(
  config: NonNullable<ReturnType<typeof getConfig>>,
  authorization: string,
  query: string,
  init: { method?: string; body?: string; prefer?: string } = {}
): Promise<Response> {
  const res = await fetch(`${config.url}/rest/v1/user_api_keys?${query}`, {
    method: init.method ?? 'GET',
    headers: {
      apikey: config.publicKey,
      Authorization: authorization,
      'Content-Type': 'application/json',
      ...(init.prefer ? { Prefer: init.prefer } : {}),
    },
    body: init.body,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Nøkkellageret svarte ${res.status}`);
  return res;
}

const bearer = (headers: IncomingHttpHeaders) =>
  headers.authorization?.startsWith('Bearer ') ? headers.authorization : null;

/** GET viser hvilke nøkler kontoen har. POST lagrer nye, og tom verdi sletter. Selve nøkkelen sendes aldri tilbake. */
export async function handleAccountKeys(
  method: string | undefined,
  headers: IncomingHttpHeaders,
  body: { keys?: Record<string, unknown> }
): Promise<Reply> {
  const fail = (status: number, errorMessage: string): Reply => ({ status, body: { ok: false, errorMessage } });
  if (method !== 'GET' && method !== 'POST') return fail(405, 'Kun GET og POST støttes');
  const config = getConfig();
  if (!config) return fail(503, 'Nøkkellagring på konto er ikke satt opp.');
  const authorization = bearer(headers);
  const userId = authorization && userIdFrom(authorization);
  if (!authorization || !userId) return fail(401, 'Du må være innlogget.');

  try {
    if (method === 'POST') {
      const rows: Row[] = [];
      const removed: string[] = [];
      for (const field of ACCOUNT_KEY_FIELDS) {
        const value = body.keys?.[field];
        if (typeof value !== 'string' || isSavedKey(value)) continue;
        const key = value.trim();
        if (key.length > 1000) return fail(400, 'Nøkkelen er for lang.');
        if (!key) removed.push(field);
        else {
          rows.push({
            user_id: userId,
            provider: field,
            ciphertext: encryptKey(config.cipherKey, userId, field, key),
            hint: key.length >= 12 ? key.slice(-4) : '',
          });
        }
      }
      if (rows.length) {
        await table(config, authorization, 'on_conflict=user_id,provider', {
          method: 'POST',
          body: JSON.stringify(rows),
          prefer: 'resolution=merge-duplicates,return=minimal',
        });
      }
      if (removed.length) {
        await table(config, authorization, `user_id=eq.${encodeURIComponent(userId)}&provider=in.(${removed.join(',')})`, { method: 'DELETE' });
      }
    }
    const res = await table(config, authorization, 'select=provider,hint');
    const keys: AccountKeys = {};
    for (const row of (await res.json()) as Row[]) keys[row.provider] = savedKeyMark(row.hint);
    return { status: 200, body: { ok: true, keys } };
  } catch (error) {
    console.error('Nøkkellager:', error instanceof Error ? error.message : error);
    return fail(502, 'Fikk ikke kontakt med kontoen din.');
  }
}

/** Bytter ut merkene fra nettleseren med de ekte nøklene, både i `body` og i `body.apiKeys`. */
export async function withAccountKeys<T extends object>(headers: IncomingHttpHeaders, body: T): Promise<T> {
  const top = body as Record<string, unknown>;
  const nested = top.apiKeys && typeof top.apiKeys === 'object' ? (top.apiKeys as Record<string, unknown>) : {};
  const wanted = ACCOUNT_KEY_FIELDS.filter((field) => isSavedKey(top[field]) || isSavedKey(nested[field]));
  if (!wanted.length) return body;

  const config = getConfig();
  const authorization = bearer(headers);
  if (!config || !authorization) throw new Error(FETCH_FAILED);

  const real: AccountKeys = {};
  try {
    const res = await table(config, authorization, `select=user_id,provider,ciphertext&provider=in.(${wanted.join(',')})`);
    for (const row of (await res.json()) as Row[]) {
      real[row.provider] = decryptKey(config.cipherKey, row.user_id, row.provider, row.ciphertext);
    }
  } catch (error) {
    console.error('Nøkkellager:', error instanceof Error ? error.message : error);
    throw new Error(FETCH_FAILED);
  }
  const swap = (source: Record<string, unknown>) => {
    const out = { ...source };
    for (const field of wanted) if (isSavedKey(out[field])) out[field] = real[field] ?? '';
    return out;
  };
  return { ...swap(top), ...(top.apiKeys ? { apiKeys: swap(nested) } : {}) } as T;
}
