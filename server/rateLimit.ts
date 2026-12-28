/**
 * Enkel, avhengighetsfri rate-limiter i minnet (per IP).
 *
 * - POST /api/*: standard 60 forespørsler per minutt per IP.
 * - Gale PIN-forsøk: standard 8 per 10 minutter per IP, deretter 429.
 *
 * Merk: Som standard ligger tilstanden i prosessminnet. På Vercel/serverless deles den kun
 * mellom varme instanser, så der er den "best effort". Sett UPSTASH_REDIS_REST_URL og
 * UPSTASH_REDIS_REST_TOKEN for et delt, varig lager (fast vindu via INCR + PEXPIRE).
 * Ved Upstash-feil faller vi tilbake til minnet (aldri "fail closed"). På VPS/Docker
 * (én prosess) fungerer minnebasert grense som forventet.
 *
 * checkPostRequestAsync/checkPinAttemptOnlyAsync er inngangene som serverne bruker;
 * de synkrone variantene er den rene minnebaserte fallbacken.
 */
import type { IncomingHttpHeaders } from 'http';
import { isPinCorrect, isServerPinConfigured, pinFromHeaders } from './auth';
import { validateRequestBody } from './validation';
import {
  upstashConfigured,
  upstashIncrWindow,
  upstashPeekWindow,
  warnUpstashOnce,
} from './kvStore';

export type LimitResult = { ok: true } | { ok: false; retryAfterSec: number };

export type WindowLimiter = {
  /** Registrer en hendelse; returnerer ok:false hvis grensen er overskredet. */
  hit(key: string, now?: number): LimitResult;
  /** Sjekk uten å registrere. */
  peek(key: string, now?: number): LimitResult;
  size(): number;
};

export function createWindowLimiter(opts: {
  max: number;
  windowMs: number;
  /** Hardt tak på antall nøkler, så kartet ikke kan vokse ubegrenset. */
  maxKeys?: number;
}): WindowLimiter {
  const { max, windowMs } = opts;
  const maxKeys = opts.maxKeys ?? 10_000;
  const hits = new Map<string, number[]>();
  let lastPrune = 0;

  function prune(now: number) {
    if (now - lastPrune < Math.min(windowMs, 60_000) && hits.size < maxKeys) return;
    lastPrune = now;
    for (const [key, stamps] of hits) {
      const fresh = stamps.filter((t) => now - t < windowMs);
      if (fresh.length === 0) hits.delete(key);
      else hits.set(key, fresh);
    }
    // Fortsatt for mange? Fjern eldste nøkler (Map beholder innsettingsrekkefølge).
    while (hits.size >= maxKeys) {
      const oldest = hits.keys().next().value;
      if (oldest === undefined) break;
      hits.delete(oldest);
    }
  }

  function state(key: string, now: number): { stamps: number[]; result: LimitResult } {
    const stamps = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (stamps.length >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((stamps[0] + windowMs - now) / 1000));
      return { stamps, result: { ok: false, retryAfterSec } };
    }
    return { stamps, result: { ok: true } };
  }

  return {
    hit(key, now = Date.now()) {
      prune(now);
      const { stamps, result } = state(key, now);
      if (!result.ok) {
        hits.set(key, stamps);
        return result;
      }
      stamps.push(now);
      hits.set(key, stamps);
      return result;
    },
    peek(key, now = Date.now()) {
      return state(key, now).result;
    },
    size: () => hits.size,
  };
}

function envInt(name: string, fallback: number): number {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

const POST_MAX = envInt('RATE_LIMIT_POST_PER_MIN', 60);
const POST_WINDOW_MS = 60_000;
const PIN_MAX = envInt('RATE_LIMIT_PIN_FAILS', 8);
const PIN_WINDOW_MS = 10 * 60_000;

const postLimiter = createWindowLimiter({ max: POST_MAX, windowMs: POST_WINDOW_MS });
const pinFailLimiter = createWindowLimiter({ max: PIN_MAX, windowMs: PIN_WINDOW_MS });

/**
 * Adressen grensen telles på. X-Forwarded-For kan skrives av den som sender forespørselen,
 * så den brukes bare når vi vet at en proxy foran oss har satt den:
 * - På Vercel setter plattformen x-real-ip.
 * - Med TRUST_PROXY=true (én proxy foran serveren) brukes siste adresse i X-Forwarded-For.
 * Ellers brukes adressen til selve tilkoblingen.
 */
export function getClientIp(
  headers: Record<string, string | string[] | undefined> | undefined,
  socketAddress?: string | null
): string {
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim();
  if (process.env.VERCEL) {
    const real = one(headers?.['x-real-ip']) || one(headers?.['x-forwarded-for'])?.split(',')[0]?.trim();
    if (real) return real;
  } else if (process.env.TRUST_PROXY === 'true') {
    const last = one(headers?.['x-forwarded-for'])?.split(',').pop()?.trim();
    if (last) return last;
  }
  return socketAddress || 'unknown';
}

export const RATE_LIMIT_MESSAGE = 'Du har sendt mange forespørsler på kort tid. Vent litt og prøv igjen.';
export const PIN_LIMIT_MESSAGE = 'For mange forsøk med feil kode. Vent litt og prøv igjen.';

/**
 * Samlet sjekk for en POST: generell grense + grense for gale PIN-forsøk.
 * `pin` er PIN oppgitt i forespørselen (body eller header), hvis noen.
 */
export function checkPostRequest(
  ip: string,
  pin?: string | null
): { ok: true } | { ok: false; retryAfterSec: number; errorMessage: string } {
  const pinBlocked = pinFailLimiter.peek(ip);
  if (!pinBlocked.ok) {
    return { ...pinBlocked, errorMessage: PIN_LIMIT_MESSAGE };
  }
  const general = postLimiter.hit(ip);
  if (!general.ok) return { ...general, errorMessage: RATE_LIMIT_MESSAGE };

  if (pin && pin.trim() && isServerPinConfigured() && !isPinCorrect(pin)) {
    pinFailLimiter.hit(ip);
  }
  return { ok: true };
}

/** For GET /api/health: tell kun gale PIN-forsøk (og blokker ved overskridelse). */
export function checkPinAttemptOnly(
  ip: string,
  pin?: string | null
): { ok: true } | { ok: false; retryAfterSec: number; errorMessage: string } {
  const blocked = pinFailLimiter.peek(ip);
  if (!blocked.ok) return { ...blocked, errorMessage: PIN_LIMIT_MESSAGE };
  if (pin && pin.trim() && isServerPinConfigured() && !isPinCorrect(pin)) {
    pinFailLimiter.hit(ip);
  }
  return { ok: true };
}

type Verdict = { ok: true } | { ok: false; retryAfterSec: number; errorMessage: string };

function retryAfter(ttlMs: number, fallbackMs: number): number {
  return Math.max(1, Math.ceil((ttlMs > 0 ? ttlMs : fallbackMs) / 1000));
}

function pinIsWrong(pin?: string | null): boolean {
  return Boolean(pin && pin.trim() && isServerPinConfigured() && !isPinCorrect(pin));
}

/**
 * Asynkron samlet sjekk for en POST. Bruker Upstash når det er konfigurert, ellers (eller ved feil)
 * den minnebaserte checkPostRequest.
 */
export async function checkPostRequestAsync(ip: string, pin?: string | null): Promise<Verdict> {
  if (!upstashConfigured()) return checkPostRequest(ip, pin);
  try {
    const pinState = await upstashPeekWindow(`imagecreator:rl:pin:${ip}`);
    if (pinState.count >= PIN_MAX) {
      return {
        ok: false,
        retryAfterSec: retryAfter(pinState.ttlMs, PIN_WINDOW_MS),
        errorMessage: PIN_LIMIT_MESSAGE,
      };
    }
    const general = await upstashIncrWindow(`imagecreator:rl:post:${ip}`, POST_WINDOW_MS);
    if (general.count > POST_MAX) {
      return {
        ok: false,
        retryAfterSec: retryAfter(general.ttlMs, POST_WINDOW_MS),
        errorMessage: RATE_LIMIT_MESSAGE,
      };
    }
    if (pinIsWrong(pin)) await upstashIncrWindow(`imagecreator:rl:pin:${ip}`, PIN_WINDOW_MS);
    return { ok: true };
  } catch (err) {
    warnUpstashOnce(err);
    return checkPostRequest(ip, pin);
  }
}

/** Asynkron variant av checkPinAttemptOnly (for GET /api/health). */
export async function checkPinAttemptOnlyAsync(ip: string, pin?: string | null): Promise<Verdict> {
  if (!upstashConfigured()) return checkPinAttemptOnly(ip, pin);
  try {
    const pinState = await upstashPeekWindow(`imagecreator:rl:pin:${ip}`);
    if (pinState.count >= PIN_MAX) {
      return {
        ok: false,
        retryAfterSec: retryAfter(pinState.ttlMs, PIN_WINDOW_MS),
        errorMessage: PIN_LIMIT_MESSAGE,
      };
    }
    if (pinIsWrong(pin)) await upstashIncrWindow(`imagecreator:rl:pin:${ip}`, PIN_WINDOW_MS);
    return { ok: true };
  } catch (err) {
    warnUpstashOnce(err);
    return checkPinAttemptOnly(ip, pin);
  }
}

export type Rejection = { status: 400 | 429; retryAfterSec?: number; body: Record<string, unknown> };

/**
 * Felles port for alle POST-kall, brukt av både den lokale serveren og Vercel.
 * Gir null når forespørselen kan gå videre, ellers svaret som skal sendes.
 */
export async function guardPost(
  headers: IncomingHttpHeaders,
  socketAddress: string | null | undefined,
  body: unknown
): Promise<Rejection | null> {
  const sentPin = (body as { accessPin?: unknown } | null | undefined)?.accessPin;
  const pin = typeof sentPin === 'string' && sentPin ? sentPin : pinFromHeaders(headers);
  const verdict = await checkPostRequestAsync(getClientIp(headers, socketAddress), pin);
  if (verdict.ok === false) {
    return {
      status: 429,
      retryAfterSec: verdict.retryAfterSec,
      body: { ok: false, code: 'rate_limited', allowBrowserFallback: false, errorMessage: verdict.errorMessage, error: verdict.errorMessage },
    };
  }
  const problem = validateRequestBody(body);
  if (problem) {
    return { status: 400, body: { ok: false, code: 'validation', allowBrowserFallback: false, errorMessage: problem, error: problem } };
  }
  return null;
}
