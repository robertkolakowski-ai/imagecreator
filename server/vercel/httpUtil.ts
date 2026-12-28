import type { IncomingMessage, ServerResponse } from 'http';
import { checkPinAttemptOnlyAsync, getClientIp, guardPost } from '../rateLimit';
import { pinFromHeaders } from '../auth';

export type NodeReq = IncomingMessage & {
  body?: unknown;
  method?: string;
};

export type NodeRes = ServerResponse & {
  status?: (code: number) => NodeRes;
  json?: (body: unknown) => void;
};

const MAX_BODY_BYTES = 8 * 1024 * 1024; // 8 MB (base64-bilder kan være store, men vi komprimerer klient-side)

export async function readJsonBody<T = Record<string, unknown>>(
  req: NodeReq
): Promise<Partial<T>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Partial<T>;
  }
  if (typeof req.body === 'string' && req.body.trim().length > 0) {
    if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
      throw new Error('Request body er for stor.');
    }
    return JSON.parse(req.body) as Partial<T>;
  }

  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
    total += buf.byteLength;
    if (total > MAX_BODY_BYTES) {
      throw new Error('Request body er for stor.');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Partial<T>;
}

export function sendJson(res: NodeRes, statusCode: number, payload: unknown): void {
  const jsonStr = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(jsonStr);
}

/**
 * Stopper POST-kall som kommer for tett eller har ugyldig innhold. Leser kroppen og legger den
 * i req.body, så readJsonBody() etterpå gir det samme. Gir true når svaret allerede er sendt.
 */
export async function rejectPost(req: NodeReq, res: NodeRes): Promise<boolean> {
  let body: unknown;
  try {
    body = await readJsonBody(req);
    req.body = body;
  } catch {
    sendJson(res, 400, { ok: false, code: 'validation', errorMessage: 'Ugyldig forespørsel.' });
    return true;
  }
  const rejection = await guardPost(req.headers, req.socket?.remoteAddress, body);
  if (!rejection) return false;
  if (rejection.retryAfterSec) res.setHeader('Retry-After', String(rejection.retryAfterSec));
  sendJson(res, rejection.status, rejection.body);
  return true;
}

/** Stopper den som prøver seg frem med mange feil koder mot /api/health. */
export async function rejectPinGuessing(req: NodeReq, res: NodeRes): Promise<boolean> {
  const verdict = await checkPinAttemptOnlyAsync(
    getClientIp(req.headers, req.socket?.remoteAddress),
    pinFromHeaders(req.headers)
  );
  if (verdict.ok !== false) return false;
  res.setHeader('Retry-After', String(verdict.retryAfterSec));
  sendJson(res, 429, { ok: false, code: 'rate_limited', errorMessage: verdict.errorMessage });
  return true;
}
