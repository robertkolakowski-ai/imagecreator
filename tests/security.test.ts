import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { buildCsp, securityHeaders, securityHeadersMiddleware } from '../server/securityHeaders';

test('produksjons-CSP: streng script-src og alle påkrevde direktiver', () => {
  const csp = buildCsp();
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'(;|$)/);
  assert.ok(!csp.includes("'unsafe-eval'"));
  assert.match(csp, /style-src [^;]*https:\/\/fonts\.googleapis\.com/);
  assert.match(csp, /font-src [^;]*https:\/\/fonts\.gstatic\.com/);
  assert.match(csp, /img-src [^;]*data: blob:/);
  assert.match(csp, /media-src [^;]*blob:/);
  assert.match(csp, /connect-src [^;]*https:\/\/\*\.hf\.space/);
  assert.match(csp, /connect-src [^;]*wss:\/\/\*\.hf\.space/);
  assert.match(csp, /connect-src [^;]*https:\/\/aihorde\.net/);
  assert.match(csp, /connect-src [^;]*https:\/\/translate\.googleapis\.com/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /object-src 'none'/);
});

test('dev-CSP tillater eval/ws kun i dev', () => {
  const dev = buildCsp({ dev: true });
  assert.match(dev, /'unsafe-eval'/);
  assert.match(dev, /connect-src [^;]*ws:/);
});

test('securityHeaders: alle hoder, HSTS kun i produksjon', () => {
  const prod = securityHeaders({ production: true });
  assert.equal(prod['X-Content-Type-Options'], 'nosniff');
  assert.equal(prod['Referrer-Policy'], 'strict-origin-when-cross-origin');
  assert.equal(prod['X-Frame-Options'], 'DENY');
  assert.match(prod['Permissions-Policy'], /camera=\(\)/);
  assert.match(prod['Permissions-Policy'], /microphone=\(\)/);
  assert.match(prod['Permissions-Policy'], /geolocation=\(\)/);
  assert.ok(prod['Strict-Transport-Security']);
  assert.ok(prod['Content-Security-Policy']);
  const dev = securityHeaders({ dev: true });
  assert.equal(dev['Strict-Transport-Security'], undefined);
});

test('Express-middleware setter hodene og kaller next()', () => {
  const set: Record<string, string> = {};
  let nextCalled = false;
  const mw = securityHeadersMiddleware({ production: true });
  mw({} as never, { setHeader: (k: string, v: string) => (set[k] = v) } as never, () => {
    nextCalled = true;
  });
  assert.ok(nextCalled);
  assert.deepEqual(set, securityHeaders({ production: true }));
});

test('vercel.json har samme sikkerhetshoder som Express (produksjon)', () => {
  const cfg = JSON.parse(fs.readFileSync(path.resolve('vercel.json'), 'utf8')) as {
    headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
  };
  const entry = cfg.headers.find((h) => h.source === '/(.*)');
  assert.ok(entry);
  const actual = Object.fromEntries(entry.headers.map((h) => [h.key, h.value]));
  assert.deepEqual(actual, securityHeaders({ production: true }));
});
