import type { IncomingMessage, ServerResponse } from 'http';
import { checkPostRequestAsync, getClientIp } from '../rateLimit';
import type { ValidationResult } from '../validation';

export type NodeReq = IncomingMessage & {
  body?: unknown;
  method?: string;
};

export type NodeRes = ServerResponse & {
  status?: (code: number) => NodeRes;
  json?: (body: unknown) => void;
};

const MAX_BODY_BYTES = 8 * 1024 * 1024; // 8 MB (base64-bilder kan være store, men vi komprimerer klient-side)

export async function readJsonBody<T = Record<string, unknown>>(req: NodeReq): Promise<Partial<T>> {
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
 * Rate limiting for POST-handlere (Upstash hvis konfigurert, ellers best effort per varm instans).
 * Leser og cacher body (req.body) slik at readJsonBody() senere gir samme data.
 * Returnerer true hvis forespørselen er blokkert og svar (429/400) allerede er sendt.
 */
export async function rejectIfRateLimited(req: NodeReq, res: NodeRes): Promise<boolean> {
  let body: Record<string, unknown> = {};
  try {
    body = (await readJsonBody(req)) as Record<string, unknown>;
    req.body = body;
  } catch (error) {
    sendJson(res, 400, {
      ok: false,
      errorMessage: error instanceof Error ? error.message : 'Ugyldig forespørsel',
    });
    return true;
  }
  const hdr = req.headers?.['x-studio-pin'] || req.headers?.['x-studio-access-code'];
  const pin =
    (typeof body.accessPin === 'string' && body.accessPin) || (Array.isArray(hdr) ? hdr[0] : hdr);
  const verdict = await checkPostRequestAsync(
    getClientIp(req.headers, req.socket?.remoteAddress),
    pin
  );
  if (verdict.ok === false) {
    res.setHeader('Retry-After', String(verdict.retryAfterSec));
    sendJson(res, 429, { ok: false, code: 'rate_limited', errorMessage: verdict.errorMessage });
    return true;
  }
  return false;
}

/**
 * Validerer den (allerede cachede) JSON-kroppen mot rutens validator.
 * Returnerer true hvis forespørselen er avvist og 400 `{ ok:false, errorMessage }` allerede er sendt.
 * Kalles etter rejectIfRateLimited(), som har lagt kroppen i req.body.
 */
export function rejectIfInvalid(
  req: NodeReq,
  res: NodeRes,
  validate: (body: unknown) => ValidationResult
): boolean {
  const errorMessage = validate(req.body ?? {});
  if (!errorMessage) return false;
  sendJson(res, 400, { ok: false, code: 'validation', errorMessage });
  return true;
}
