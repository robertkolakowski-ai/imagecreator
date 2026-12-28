/**
 * Sikkerhetshoder for alle svar. vercel.json har de samme for Vercel, og tests/security.test.ts
 * passer på at de to er like.
 *
 * Innholdsreglene (CSP) sendes foreløpig som Content-Security-Policy-Report-Only: nettleseren
 * skriver brudd i konsollen, men stopper ingenting. Når appen er prøvd med ekte bilder uten
 * brudd, kan CSP_HEADER byttes til 'Content-Security-Policy'.
 */
import type { NextFunction, Request, Response } from 'express';

export const CSP_HEADER = 'Content-Security-Policy-Report-Only';

const HF_HTTP = ['https://huggingface.co', 'https://*.huggingface.co', 'https://*.hf.space'];
const HF_WS = ['wss://*.hf.space', 'wss://huggingface.co'];
const HORDE = ['https://aihorde.net', 'https://*.aihorde.net', 'https://*.r2.cloudflarestorage.com', 'https://*.r2.dev'];
const FAL_MEDIA = ['https://fal.media', 'https://*.fal.media'];
/** Innlogging og skylagring. */
const ACCOUNT_HTTP = ['https://*.supabase.co'];
const ACCOUNT_WS = ['wss://*.supabase.co'];

export function buildCsp(): string {
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': ["'self'"],
    'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com'],
    'img-src': ["'self'", 'data:', 'blob:', ...HF_HTTP, ...HORDE, ...FAL_MEDIA, ...ACCOUNT_HTTP],
    'media-src': ["'self'", 'data:', 'blob:', ...HF_HTTP, ...FAL_MEDIA, ...ACCOUNT_HTTP],
    'connect-src': [
      "'self'",
      'data:',
      'blob:',
      ...HF_HTTP,
      ...HF_WS,
      ...HORDE,
      ...FAL_MEDIA,
      ...ACCOUNT_HTTP,
      ...ACCOUNT_WS,
      'https://translate.googleapis.com',
    ],
    'worker-src': ["'self'", 'blob:'],
    'manifest-src': ["'self'"],
    'object-src': ["'none'"],
    'frame-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(' ')}`)
    .join('; ');
}

/** Hodene som sendes i produksjon. Under utvikling sendes de uten CSP og HSTS. */
export function securityHeaders(opts: { production?: boolean } = {}): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  };
  if (opts.production) {
    headers[CSP_HEADER] = buildCsp();
    headers['Strict-Transport-Security'] = 'max-age=63072000; includeSubDomains';
  }
  return headers;
}

export function securityHeadersMiddleware(opts: { production?: boolean } = {}) {
  const entries = Object.entries(securityHeaders(opts));
  return (_req: Request, res: Response, next: NextFunction) => {
    for (const [name, value] of entries) res.setHeader(name, value);
    next();
  };
}
