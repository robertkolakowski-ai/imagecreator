/**
 * Sikkerhetshoder for alle svar (Express-middleware, uten helmet-avhengighet).
 * vercel.json har samme policy for statiske filer/serverless (holdes i synk via tests/security.test.ts).
 *
 * CSP er bygget fra verten frontend faktisk bruker:
 * - Google Fonts (fonts.googleapis.com / fonts.gstatic.com), inline-stiler fra React/Tailwind.
 * - data:/blob:-bilder og -media (generert/lastet opp innhold, inline SVG-favicon).
 * - Nettleser-fallback som kaller leverandører direkte: Hugging Face Spaces via @gradio/client
 *   (huggingface.co, *.hf.space, https + wss), AI Horde (aihorde.net + R2-bildelagring)
 *   og Google Translate (translate.googleapis.com).
 * - Video fra fal.ai (*.fal.media) og Hugging Face Spaces.
 */
import type { NextFunction, Request, Response } from 'express';

const HF_HTTP = ['https://huggingface.co', 'https://*.huggingface.co', 'https://*.hf.space'];
const HF_WS = ['wss://*.hf.space', 'wss://huggingface.co'];
const HORDE = ['https://aihorde.net', 'https://*.aihorde.net'];
const HORDE_STORAGE = ['https://*.r2.cloudflarestorage.com', 'https://*.r2.dev'];
const FAL_MEDIA = ['https://fal.media', 'https://*.fal.media'];

export type CspOptions = { dev?: boolean };

export function buildCsp(opts: CspOptions = {}): string {
  const dev = Boolean(opts.dev);
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': dev ? ["'self'", "'unsafe-inline'", "'unsafe-eval'"] : ["'self'"],
    'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com'],
    'img-src': [
      "'self'",
      'data:',
      'blob:',
      ...HF_HTTP,
      ...HORDE,
      ...HORDE_STORAGE,
      ...FAL_MEDIA,
    ],
    'media-src': ["'self'", 'data:', 'blob:', ...HF_HTTP, ...FAL_MEDIA],
    'connect-src': [
      "'self'",
      'data:',
      'blob:',
      ...HF_HTTP,
      ...HF_WS,
      ...HORDE,
      ...HORDE_STORAGE,
      'https://translate.googleapis.com',
      ...(dev ? ['ws:', 'wss:'] : []),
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

export type SecurityHeaderOptions = {
  /** Produksjon: sender HSTS og streng CSP. */
  production?: boolean;
  /** Vite dev-server: avslappet CSP (HMR, eval). */
  dev?: boolean;
};

export function securityHeaders(opts: SecurityHeaderOptions = {}): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Security-Policy': buildCsp({ dev: opts.dev }),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  };
  if (opts.production) {
    headers['Strict-Transport-Security'] = 'max-age=63072000; includeSubDomains';
  }
  return headers;
}

/** Express-middleware: setter sikkerhetshodene på alle svar. */
export function securityHeadersMiddleware(opts: SecurityHeaderOptions = {}) {
  const entries = Object.entries(securityHeaders(opts));
  return (_req: Request, res: Response, next: NextFunction) => {
    for (const [name, value] of entries) res.setHeader(name, value);
    next();
  };
}
