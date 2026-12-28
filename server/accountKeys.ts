import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import type { IncomingHttpHeaders } from 'http';
import {
  ACCOUNT_KEY_FIELDS,
  type AccountKeyField,
  type AccountKeys,
  isSavedKey,
  savedKeyMark,
  SHARED_KEY,
  type SharedKeyStatus,
} from '../agents/accountKeys';
import { accountServer, bearer } from './auth';

type Row = { user_id: string; provider: AccountKeyField; ciphertext: string; hint: string };
type Reply = { status: number; body: { ok: boolean; keys?: AccountKeys; errorMessage?: string } };

/** Nøkkelen kunne ikke brukes. Brukeren skal få vite hvorfor, ikke få et gratisbilde i stedet. */
export class KeyError extends Error {}

/** Bare feil vi har skrevet selv, sendes til brukeren. Resten logges. */
export function publicErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof KeyError) return error.message;
  console.error(fallback, error);
  return fallback;
}

const FETCH_FAILED = 'Fikk ikke hentet nøkkelen fra kontoen din. Last siden på nytt, og prøv igjen.';

function getConfig() {
  const secret = process.env.API_KEY_ENCRYPTION_SECRET?.trim();
  const server = accountServer();
  if (!secret || secret.length < 32 || !server) return null;
  return { cipherKey: createHash('sha256').update(secret).digest(), ...server };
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

type Config = NonNullable<ReturnType<typeof getConfig>>;

const table = (config: Config, authorization: string, query: string, init?: Parameters<typeof rest>[3]) =>
  rest(config, authorization, `user_api_keys?${query}`, init);

const rpc = (config: Config, authorization: string, name: string, args: object) =>
  rest(config, authorization, `rpc/${name}`, { method: 'POST', body: JSON.stringify(args) });

async function rest(
  config: Config,
  authorization: string,
  path: string,
  init: { method?: string; body?: string; prefer?: string } = {}
): Promise<Response> {
  const res = await fetch(`${config.url}/rest/v1/${path}`, {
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

/** Om eieren deler nøkkelen sin. Svarer ikke databasen på det, virker brukerens egne nøkler likevel. */
async function canBorrowKey(config: Config, authorization: string): Promise<boolean> {
  try {
    const status = (await (await rpc(config, authorization, 'shared_key_status', {})).json()) as SharedKeyStatus | null;
    return Boolean(status && !status.isOwner && status.enabled && status.hasKey);
  } catch {
    return false;
  }
}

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
    if (!keys.falKey && (await canBorrowKey(config, authorization))) keys.falKey = SHARED_KEY;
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
  // En lånt nøkkel hentes bare gjennom runWithAccountKeys, som trekker prisen fra grensen først.
  if (!wanted.length) return body;

  const config = getConfig();
  const authorization = bearer(headers);
  if (!config || !authorization) throw new KeyError(FETCH_FAILED);

  const real: AccountKeys = {};
  const own = wanted.filter((field) => top[field] !== SHARED_KEY && nested[field] !== SHARED_KEY);
  try {
    if (own.length) {
      const res = await table(config, authorization, `select=user_id,provider,ciphertext&provider=in.(${own.join(',')})`);
      for (const row of (await res.json()) as Row[]) {
        real[row.provider] = decryptKey(config.cipherKey, row.user_id, row.provider, row.ciphertext);
      }
    }
  } catch (error) {
    console.error('Nøkkellager:', error instanceof Error ? error.message : error);
    throw new KeyError(FETCH_FAILED);
  }
  return replaceMarks(body, (field) => real[field] ?? '');
}

function replaceMarks<T extends object>(body: T, valueFor: (field: AccountKeyField, mark: unknown) => unknown): T {
  const swap = (source: Record<string, unknown>) => {
    const out = { ...source };
    for (const field of ACCOUNT_KEY_FIELDS) if (isSavedKey(out[field])) out[field] = valueFor(field, out[field]);
    return out;
  };
  const top = body as Record<string, unknown>;
  const nested = top.apiKeys;
  return {
    ...swap(top),
    ...(nested && typeof nested === 'object' ? { apiKeys: swap(nested as Record<string, unknown>) } : {}),
  } as T;
}

type PaidOutput = {
  ok: boolean;
  costOre?: number;
  actualCostOre?: number;
  costNok?: number;
  errorMessage?: string;
  attempts?: Array<{ error?: string }>;
};

/** Ved tidsavbrudd vet vi ikke om fal.ai tok betalt. Da blir hele prisen stående. */
const MAYBE_CHARGED = /abort|tidsavbrudd|ha tatt betalt/i;

function chargedOre(output: PaidOutput, priceOre: number): number {
  const errors = [output.errorMessage, ...(output.attempts ?? []).map((a) => a.error)];
  if (errors.some((text) => text && MAYBE_CHARGED.test(text))) return Math.max(priceOre, paidOre(output));
  return output.ok ? paidOre(output) : 0;
}

const paidOre = (output: PaidOutput) =>
  Math.ceil(output.actualCostOre ?? output.costOre ?? (output.costNok ?? 0) * 100);

const kroner = (ore: number) => `${(ore / 100).toLocaleString('nb-NO', { maximumFractionDigits: 2 })} kr`;

/**
 * Kjører en jobb hos fal.ai med brukerens egen nøkkel, eller med eierens delte nøkkel.
 * Lånes nøkkelen, trekkes prisen fra månedsgrensen før jobben starter og rettes når den er ferdig.
 */
export async function runWithAccountKeys<T extends object, O extends PaidOutput>(
  headers: IncomingHttpHeaders,
  body: T,
  priceOre: number,
  run: (body: T) => Promise<O>
): Promise<O> {
  // Gratis bilder trenger ingen nøkkel, og skal virke selv om kontoen ikke svarer.
  if (priceOre <= 0) return run(replaceMarks(body, () => ''));

  let borrowed = false;
  replaceMarks(body, (_field, mark) => {
    borrowed ||= mark === SHARED_KEY;
    return mark;
  });
  const withOwn = await withAccountKeys(headers, borrowed ? replaceMarks(body, (_f, mark) => (mark === SHARED_KEY ? '' : mark)) : body);
  if (!borrowed) return run(withOwn);

  const config = getConfig();
  const authorization = bearer(headers);
  if (!config || !authorization) throw new KeyError(FETCH_FAILED);
  const code = randomBytes(32).toString('hex');
  let loan: { id: string; userId: string; ciphertext: string; problem?: 'off' | 'limit'; limitOre: number; usedOre: number };
  let falKey: string;
  try {
    const res = await rpc(config, authorization, 'reserve_shared_key', {
      price_ore: Math.ceil(priceOre),
      new_settle_hash: createHash('sha256').update(code).digest('hex'),
    });
    loan = await res.json();
    falKey = loan.problem ? '' : decryptKey(config.cipherKey, loan.userId, 'falKey', loan.ciphertext);
  } catch (error) {
    console.error('Delt nøkkel:', error instanceof Error ? error.message : error);
    throw new KeyError(FETCH_FAILED);
  }
  if (loan.problem === 'limit') {
    throw new KeyError(
      `Dette koster ca. ${kroner(priceOre)}, og du har brukt ${kroner(loan.usedOre)} av ${kroner(loan.limitOre)} denne måneden. Velg en billigere modell eller gratis, eller be eieren om å øke grensen.`
    );
  }
  if (loan.problem) throw new KeyError('fal.ai-nøkkelen deles ikke lenger. Velg gratis, eller legg inn din egen nøkkel.');

  const source = body as { apiKeys?: { falKey?: unknown } };
  const ready = source.apiKeys?.falKey === SHARED_KEY
    ? { ...withOwn, apiKeys: { ...(withOwn as { apiKeys: object }).apiKeys, falKey } }
    : { ...withOwn, falKey };
  const settle = async (output: PaidOutput) => {
    const actual = chargedOre(output, Math.ceil(priceOre));
    if (actual === Math.ceil(priceOre)) return;
    // Feiler dette, står den antatte prisen. Bildet skal ikke gå tapt av den grunn.
    await rpc(config, authorization, 'settle_shared_key', { usage_id: loan.id, settle_code: code, actual_ore: actual })
      .catch((error) => console.error('Delt nøkkel:', error instanceof Error ? error.message : error));
  };
  try {
    const output = await run(ready);
    await settle(output);
    return output;
  } catch (error) {
    await settle({ ok: false, errorMessage: error instanceof Error ? error.message : '' });
    throw error;
  }
}
