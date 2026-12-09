import test from 'node:test';
import assert from 'node:assert/strict';
import { checkPinAttemptOnlyAsync, checkPostRequestAsync } from '../server/rateLimit';
import { resetUpstashWarning, upstashPipeline } from '../server/kvStore';

const ENV = ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'STUDIO_ACCESS_CODE'] as const;

async function withUpstash(
  fakeFetch: typeof fetch,
  fn: () => Promise<void>,
  extraEnv: Partial<Record<(typeof ENV)[number], string>> = {}
) {
  const savedEnv: Record<string, string | undefined> = {};
  for (const k of ENV) savedEnv[k] = process.env[k];
  const savedFetch = globalThis.fetch;
  const savedWarn = console.warn;
  process.env.UPSTASH_REDIS_REST_URL = 'https://fake-upstash.example.com';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'tok';
  Object.assign(process.env, extraEnv);
  globalThis.fetch = fakeFetch;
  resetUpstashWarning();
  try {
    await fn();
  } finally {
    globalThis.fetch = savedFetch;
    console.warn = savedWarn;
    for (const k of ENV) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

test('uten Upstash-miljø brukes minnet og fetch kalles aldri', async () => {
  const savedFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = (async () => {
    calls++;
    return json([]);
  }) as typeof fetch;
  try {
    const r = await checkPostRequestAsync('mem-ip-1');
    assert.equal(r.ok, true);
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = savedFetch;
  }
});

test('med Upstash: INCR/PEXPIRE-pipeline brukes og grensen over 30/min gir 429-resultat', async () => {
  const seen: unknown[] = [];
  await withUpstash(
    (async (url: unknown, init?: RequestInit) => {
      assert.equal(String(url), 'https://fake-upstash.example.com/pipeline');
      assert.equal((init?.headers as Record<string, string>).Authorization, 'Bearer tok');
      const cmds = JSON.parse(String(init?.body)) as string[][];
      seen.push(cmds);
      if (cmds[0][0] === 'GET') return json([{ result: null }, { result: -2 }]);
      return json([{ result: 31 }, { result: 1 }, { result: 42000 }]);
    }) as typeof fetch,
    async () => {
      const r = await checkPostRequestAsync('up-ip-1');
      assert.equal(r.ok, false);
      if (r.ok === false) assert.equal(r.retryAfterSec, 42);
      const flat = JSON.stringify(seen);
      assert.match(flat, /INCR/);
      assert.match(flat, /PEXPIRE/);
    }
  );
});

test('Upstash-feil: faller tilbake til minnet (fail open) og logger kun én gang', async () => {
  let warnings = 0;
  let calls = 0;
  await withUpstash(
    (async () => {
      calls++;
      throw new Error('nettverk nede');
    }) as typeof fetch,
    async () => {
      console.warn = () => {
        warnings++;
      };
      for (let i = 0; i < 3; i++) {
        const r = await checkPostRequestAsync('fallback-ip');
        assert.equal(r.ok, true);
      }
      const h = await checkPinAttemptOnlyAsync('fallback-ip');
      assert.equal(h.ok, true);
      assert.equal(warnings, 1);
      assert.ok(calls >= 3);
    }
  );
});

test('Upstash HTTP 500 og kommandofeil gir fallback til minnet', async () => {
  await withUpstash((async () => json({ error: 'x' }, 500)) as typeof fetch, async () => {
    console.warn = () => {};
    assert.equal((await checkPostRequestAsync('http500-ip')).ok, true);
  });
  await withUpstash(
    (async () => json([{ error: 'ERR noe' }, { result: 1 }, { result: 1 }])) as typeof fetch,
    async () => {
      console.warn = () => {};
      assert.equal((await checkPostRequestAsync('cmderr-ip')).ok, true);
    }
  );
});

test('Upstash-timeout (abort) kaster og gir fallback', async () => {
  await withUpstash(
    ((_url: unknown, init?: RequestInit) =>
      new Promise((_res, rej) => {
        init?.signal?.addEventListener('abort', () => rej(new Error('aborted')));
      })) as typeof fetch,
    async () => {
      console.warn = () => {};
      await assert.rejects(() => upstashPipeline([['GET', 'k']], 20));
      assert.equal((await checkPostRequestAsync('timeout-ip')).ok, true);
    }
  );
});

test('Upstash: for mange feil PIN-forsøk blokkerer', async () => {
  await withUpstash(
    (async (_u: unknown, init?: RequestInit) => {
      const cmds = JSON.parse(String(init?.body)) as string[][];
      if (cmds[0][0] === 'GET') return json([{ result: '8' }, { result: 300000 }]);
      return json([{ result: 1 }, { result: 1 }, { result: 60000 }]);
    }) as typeof fetch,
    async () => {
      const r = await checkPostRequestAsync('pin-ip', 'feil');
      assert.equal(r.ok, false);
      if (r.ok === false) assert.equal(r.retryAfterSec, 300);
    },
    { STUDIO_ACCESS_CODE: 'riktig' }
  );
});
