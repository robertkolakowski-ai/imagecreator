import { ACCOUNT_KEY_FIELDS, type AccountKeyField, type AccountKeys, isOwnSavedKey, isSavedKey } from '@agents/accountKeys';
import type { ProviderApiKeys } from '../types/studio';

/** Hvor nøklene havnet: på kontoen, bare på enheten, eller på enheten fordi kontoen ikke svarte. */
export type KeySaveResult = 'account' | 'device' | 'failed';

type TokenSource = () => Promise<string | null>;
let getToken: TokenSource = async () => null;

export function setAccountTokenSource(source: TokenSource): void {
  getToken = source;
}

const JSON_HEADERS = { 'Content-Type': 'application/json' };

/** Innloggingen sendes bare med når serveren trenger den for å hente en lagret nøkkel. */
export async function requestHeaders(keys?: ProviderApiKeys): Promise<Record<string, string>> {
  if (!keys || !ACCOUNT_KEY_FIELDS.some((field) => isSavedKey(keys[field]))) return JSON_HEADERS;
  const token = await getToken().catch(() => null);
  return token ? { ...JSON_HEADERS, Authorization: `Bearer ${token}` } : JSON_HEADERS;
}

async function call(changes?: AccountKeys): Promise<AccountKeys> {
  const token = await getToken();
  if (!token) throw new Error('Ikke innlogget');
  const res = await fetch('/api/keys', {
    method: changes ? 'POST' : 'GET',
    headers: { ...JSON_HEADERS, Authorization: `Bearer ${token}` },
    body: changes && JSON.stringify({ keys: changes }),
  });
  const data = (await res.json()) as { ok: boolean; keys?: AccountKeys; errorMessage?: string };
  if (!data.ok || !data.keys) throw new Error(data.errorMessage || 'Ukjent feil');
  return data.keys;
}

export const fetchAccountKeys = () => call();
export const saveAccountKeys = (changes: AccountKeys) => call(changes);

/** Det brukeren endret: nye nøkler, og tom verdi for lagrede nøkler som er fjernet. */
export function changedKeys(before: ProviderApiKeys, next: ProviderApiKeys): AccountKeys {
  const changes: AccountKeys = {};
  for (const field of ACCOUNT_KEY_FIELDS) {
    const value = next[field].trim();
    if (value ? !isSavedKey(value) : isOwnSavedKey(before[field])) changes[field] = value;
  }
  return changes;
}

/**
 * Nøkler i nettleseren som skal opp på kontoen. Har kontoen alt en nøkkel, gjelder den,
 * med mindre nøkkelen her er en endring som ikke ble lagret sist (`unsaved`).
 */
export function keysToUpload(local: ProviderApiKeys, account: AccountKeys, unsaved: AccountKeyField[]): AccountKeys {
  const out: AccountKeys = {};
  for (const field of ACCOUNT_KEY_FIELDS) {
    const value = local[field].trim();
    if (value && !isSavedKey(value) && (!isOwnSavedKey(account[field]) || unsaved.includes(field))) out[field] = value;
  }
  return out;
}

/** Bytter nøklene i nettleseren med det kontoen har. En nøkkel som er skrevet inn i mellomtiden, beholdes. */
export function applyAccountKeys(current: ProviderApiKeys, account: AccountKeys, handled: ProviderApiKeys): ProviderApiKeys {
  const next = { ...current };
  for (const field of ACCOUNT_KEY_FIELDS) {
    if (current[field] === handled[field]) next[field] = account[field] ?? '';
  }
  // Første gang fal-nøkkelen dukker opp på en enhet, tas den i bruk der.
  if (!current.falKey && next.falKey && next.activeProvider === 'builtin_free') next.activeProvider = 'fal';
  return next;
}
