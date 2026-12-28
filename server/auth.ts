import { createHash, timingSafeEqual } from 'crypto';
import type { IncomingHttpHeaders } from 'http';

/** Adressen og den offentlige nøkkelen til kontotjenesten, eller null når innlogging ikke er satt opp. */
export function accountServer(): { url: string; publicKey: string } | null {
  const url = process.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const publicKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  return url && publicKey ? { url, publicKey } : null;
}

export const bearer = (headers: IncomingHttpHeaders): string | null =>
  headers.authorization?.startsWith('Bearer ') ? headers.authorization : null;

/** STUDIO_ACCESS_CODE er en felles kode som låser opp serverens nøkler uten konto. */
export function isServerPinConfigured(): boolean {
  return Boolean(process.env.STUDIO_ACCESS_CODE?.trim());
}

const digest = (text: string) => createHash('sha256').update(text).digest();

/** Sammenligner koden uten at svartiden røper hvor mye av den som var riktig. */
export const isPinCorrect = (pin: unknown): boolean =>
  isServerPinConfigured() &&
  typeof pin === 'string' &&
  timingSafeEqual(digest(pin.trim()), digest(process.env.STUDIO_ACCESS_CODE!.trim()));

/** Koden slik forespørselen sendte den i hodet, om den gjorde det. */
export function pinFromHeaders(headers: IncomingHttpHeaders): string | undefined {
  const raw = headers['x-studio-pin'] || headers['x-studio-access-code'];
  return Array.isArray(raw) ? raw[0] : raw;
}

/** Spør databasen, som også kontrollerer at innloggingen er ekte. */
async function isApprovedMember(authorization: string): Promise<boolean> {
  const server = accountServer();
  if (!server) return false;
  try {
    const res = await fetch(`${server.url}/rest/v1/rpc/is_approved_member`, {
      method: 'POST',
      headers: { apikey: server.publicKey, Authorization: authorization, 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(4000),
    });
    return res.ok && (await res.json()) === true;
  } catch (error) {
    console.error('Godkjenning:', error instanceof Error ? error.message : error);
    return false;
  }
}

/**
 * Om forespørselen kan bruke nøklene i serverens miljøvariabler (FAL_KEY, HF_TOKEN og de andre).
 * Med innlogging satt opp kreves en godkjent konto eller riktig kode. Uten innlogging gjelder bare koden,
 * og er den heller ikke satt, er nøklene åpne for alle som når serveren.
 */
export async function mayUseServerKeys(headers: IncomingHttpHeaders, pin?: unknown): Promise<boolean> {
  if (!Object.values(getServerKeyConfig()).some(Boolean) && !process.env.HORDE_API_KEY?.trim()) return false;
  if (isPinCorrect(pin)) return true;
  if (!accountServer()) return !isServerPinConfigured();
  const authorization = bearer(headers);
  return authorization ? isApprovedMember(authorization) : false;
}

export type PublicServerKeyConfig = {
  fal: boolean;
  hf: boolean;
  together: boolean;
  openai: boolean;
  gemini: boolean;
};

export function getServerKeyConfig(): PublicServerKeyConfig {
  return {
    fal: Boolean(process.env.FAL_KEY),
    hf: Boolean(process.env.HF_TOKEN),
    together: Boolean(process.env.TOGETHER_API_KEY),
    openai: Boolean(process.env.OPENAI_API_KEY),
    gemini: Boolean(process.env.GEMINI_API_KEY),
  };
}

const NO_KEYS: PublicServerKeyConfig = { fal: false, hf: false, together: false, openai: false, gemini: false };

/** Svaret om nøkler i /api/health. Hvilke nøkler som finnes, vises bare til den som kan bruke dem. */
export async function describeServerKeys(headers: IncomingHttpHeaders) {
  const pin = pinFromHeaders(headers);
  const allowed = await mayUseServerKeys(headers, pin);
  const unlocked = allowed || !isServerPinConfigured() || isPinCorrect(pin);
  return {
    pinProtected: isServerPinConfigured(),
    pinAuthorized: unlocked,
    // Eldre utgaver av nettsiden leser pinValid.
    pinValid: unlocked,
    serverKeysConfigured: allowed ? getServerKeyConfig() : NO_KEYS,
    serverKeysVisible: allowed,
  };
}
