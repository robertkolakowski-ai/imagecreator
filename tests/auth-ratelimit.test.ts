import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPublicServerKeyConfig,
  isRequestPinAuthorized,
  pinMatches,
  resolveServerKey,
} from '../server/auth';
import { checkPostRequest, createWindowLimiter, getClientIp } from '../server/rateLimit';

const KEYS = [
  'STUDIO_ACCESS_CODE',
  'ALLOW_UNPROTECTED_SERVER_KEYS',
  'FAL_KEY',
  'HF_TOKEN',
  'OPENAI_API_KEY',
  'TOGETHER_API_KEY',
  'GEMINI_API_KEY',
] as const;

function withEnv(env: Partial<Record<(typeof KEYS)[number], string>>, fn: () => void) {
  const saved: Record<string, string | undefined> = {};
  for (const k of KEYS) {
    saved[k] = process.env[k];
    delete process.env[k];
  }
  Object.assign(process.env, env);
  try {
    fn();
  } finally {
    for (const k of KEYS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  }
}

test('uten PIN og uten opt-out er betalte server-nøkler låst', () => {
  withEnv({ FAL_KEY: 'fal', HF_TOKEN: 'hf' }, () => {
    assert.equal(isRequestPinAuthorized(undefined), false);
    assert.equal(resolveServerKey('fal', undefined), '');
    assert.equal(resolveServerKey('hf', undefined), 'hf');
    const cfg = getPublicServerKeyConfig(undefined);
    assert.equal(cfg.fal, false);
    assert.equal(cfg.hf, true);
  });
});

test('ALLOW_UNPROTECTED_SERVER_KEYS=true gjenoppretter gammel oppførsel', () => {
  withEnv({ FAL_KEY: 'fal', ALLOW_UNPROTECTED_SERVER_KEYS: 'true' }, () => {
    assert.equal(isRequestPinAuthorized(undefined), true);
    assert.equal(resolveServerKey('fal', undefined), 'fal');
  });
});

test('med PIN kreves riktig kode; HF-token låses også', () => {
  withEnv({ STUDIO_ACCESS_CODE: 'hemmelig', FAL_KEY: 'fal', HF_TOKEN: 'hf' }, () => {
    assert.equal(resolveServerKey('fal', 'feil'), '');
    assert.equal(resolveServerKey('hf', undefined), '');
    assert.equal(resolveServerKey('fal', ' hemmelig '), 'fal');
    assert.equal(pinMatches('hemmelig'), true);
    assert.equal(pinMatches('hemmeli'), false);
    assert.equal(getPublicServerKeyConfig('feil').fal, false);
    assert.equal(getPublicServerKeyConfig('hemmelig').fal, true);
  });
});

test('rate limiter blokkerer over grensen og slipper gjennom etter vinduet', () => {
  const l = createWindowLimiter({ max: 3, windowMs: 1000 });
  assert.equal(l.hit('a', 0).ok, true);
  assert.equal(l.hit('a', 1).ok, true);
  assert.equal(l.hit('a', 2).ok, true);
  const blocked = l.hit('a', 3);
  assert.equal(blocked.ok, false);
  if (blocked.ok === false) assert.ok(blocked.retryAfterSec >= 1);
  assert.equal(l.hit('b', 3).ok, true);
  assert.equal(l.hit('a', 1100).ok, true);
});

test('rate limiter rydder opp og har tak på antall nøkler', () => {
  const l = createWindowLimiter({ max: 1, windowMs: 100, maxKeys: 5 });
  for (let i = 0; i < 50; i++) l.hit(`ip${i}`, i);
  assert.ok(l.size() <= 5);
  l.hit('x', 10_000);
  l.hit('y', 20_000);
  assert.ok(l.size() <= 2);
});

test('getClientIp bruker første hopp i X-Forwarded-For', () => {
  assert.equal(getClientIp({ 'x-forwarded-for': '1.2.3.4, 5.6.7.8' }, '9.9.9.9'), '1.2.3.4');
  assert.equal(getClientIp({}, '9.9.9.9'), '9.9.9.9');
});

test('8 gale PIN-forsøk gir 429', () => {
  withEnv({ STUDIO_ACCESS_CODE: 'riktig' }, () => {
    const ip = 'test-pin-ip';
    for (let i = 0; i < 8; i++) assert.equal(checkPostRequest(ip, 'feil').ok, true);
    const r = checkPostRequest(ip, 'riktig');
    assert.equal(r.ok, false);
  });
});
