/**
 * Typet feil fra klientens kall mot /api/*. Bærer HTTP-status, en stabil feilkode,
 * serverens egen feilmelding og eventuell Retry-After, slik at UI kan velge riktig melding
 * uten å regex-matche tekst.
 */
export type StudioApiErrorCode =
  | 'rate_limited'
  | 'unauthorized'
  | 'budget_exceeded'
  | 'validation'
  | 'network'
  | 'timeout'
  | 'provider_unavailable'
  | 'unknown';

export interface StudioApiErrorInit {
  status: number;
  code: StudioApiErrorCode;
  errorMessage?: string;
  retryAfterSeconds?: number;
  endpoint?: string;
}

export class StudioApiError extends Error {
  readonly status: number;
  readonly code: StudioApiErrorCode;
  readonly errorMessage?: string;
  readonly retryAfterSeconds?: number;
  readonly endpoint?: string;

  constructor(init: StudioApiErrorInit) {
    super(init.errorMessage || `${init.endpoint ?? 'API'} svarte HTTP ${init.status}`);
    this.name = 'StudioApiError';
    this.status = init.status;
    this.code = init.code;
    this.errorMessage = init.errorMessage;
    this.retryAfterSeconds = init.retryAfterSeconds;
    this.endpoint = init.endpoint;
  }
}

export function isStudioApiError(e: unknown): e is StudioApiError {
  return e instanceof StudioApiError;
}

const SERVER_CODES: ReadonlySet<string> = new Set([
  'rate_limited',
  'validation',
  'budget_exceeded',
  'unauthorized',
]);

/** Koder serveren sender i feil-JSON (`{ ok:false, code, errorMessage }`). */
export function isServerCode(x: unknown): x is StudioApiErrorCode {
  return typeof x === 'string' && SERVER_CODES.has(x);
}

const BUDGET_TEXT = /budsjett|budget/i;

/** Koder der serveren har gitt et endelig svar: klienten skal IKKE falle tilbake til direkte leverandørkall. */
const FINAL_CODES: ReadonlySet<StudioApiErrorCode> = new Set([
  'rate_limited',
  'unauthorized',
  'budget_exceeded',
  'validation',
]);

export function isFinalApiError(e: unknown): e is StudioApiError {
  return isStudioApiError(e) && FINAL_CODES.has(e.code);
}

export function codeFromStatus(status: number, errorMessage?: string): StudioApiErrorCode {
  if (status === 429) return 'rate_limited';
  if (status === 401 || status === 403) return 'unauthorized';
  if (status === 402 || (errorMessage && BUDGET_TEXT.test(errorMessage) && status !== 400)) {
    return 'budget_exceeded';
  }
  if (status === 400 || status === 413 || status === 422) return 'validation';
  if (status === 408 || status === 504) return 'timeout';
  if (status === 502 || status === 503) return 'provider_unavailable';
  return 'unknown';
}

/** Leser Retry-After (sekunder, eller HTTP-dato) til et heltall sekunder. */
export function parseRetryAfter(
  value: string | null | undefined,
  now = Date.now()
): number | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (/^\d+(\.\d+)?$/.test(trimmed)) return Math.max(1, Math.ceil(Number(trimmed)));
  const when = Date.parse(trimmed);
  if (Number.isFinite(when)) return Math.max(1, Math.ceil((when - now) / 1000));
  return undefined;
}

function extractMessage(body: unknown): string | undefined {
  if (body && typeof body === 'object') {
    const m =
      (body as { errorMessage?: unknown; error?: unknown }).errorMessage ??
      (body as { error?: unknown }).error;
    if (typeof m === 'string' && m.trim()) return m.trim();
  }
  return undefined;
}

/** Bygger en StudioApiError fra et HTTP-svar (status, valgfri JSON-body og Retry-After-header). */
export function apiErrorFromResponse(
  res: { status: number; headers?: { get(name: string): string | null } },
  body: unknown,
  endpoint?: string
): StudioApiError {
  const errorMessage = extractMessage(body);
  const explicit = body && typeof body === 'object' ? (body as { code?: unknown }).code : undefined;
  // Serverens maskinlesbare kode har forrang; statuskode og tekst er reserve for eldre servere.
  const code = isServerCode(explicit) ? explicit : codeFromStatus(res.status, errorMessage);
  return new StudioApiError({
    status: res.status,
    code,
    errorMessage,
    retryAfterSeconds: parseRetryAfter(res.headers?.get('Retry-After')),
    endpoint,
  });
}

/** Nettverksfeil (fetch kastet) eller tidsavbrudd (AbortError / TimeoutError). */
export function apiErrorFromException(e: unknown, endpoint?: string): StudioApiError {
  if (isStudioApiError(e)) return e;
  const name = e instanceof Error ? e.name : '';
  const timeout = name === 'AbortError' || name === 'TimeoutError';
  return new StudioApiError({
    status: 0,
    code: timeout ? 'timeout' : 'network',
    errorMessage: e instanceof Error ? e.message : undefined,
    endpoint,
  });
}

/** Parser tekst som JSON uten å kaste. */
export function safeParseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
