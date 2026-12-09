import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addSpendNok,
  BUDGET_EXHAUSTED_MESSAGE,
  getBudgetLimitNok,
  getServerBudgetStatus,
  getSpentNok,
  isBudgetExhausted,
  resetBudgetMemory,
  utcDayKey,
} from '../server/budget';
import { resetUpstashWarning } from '../server/kvStore';
import { executeServerImageSynthesis } from '../server/providers';

const ENV = [
  'SERVER_DAILY_BUDGET_NOK',
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
  'FAL_KEY',
  'STUDIO_ACCESS_CODE',
  'ALLOW_UNPROTECTED_SERVER_KEYS',
  'HF_TOKEN',
] as const;

async function withEnv(
  env: Partial<Record<(typeof ENV)[number], string>>,
  fn: () => Promise<void>
) {
  const saved: Record<string, string | undefined> = {};
  for (const k of ENV) {
    saved[k] = process.env[k];
    delete process.env[k];
  }
  Object.assign(process.env, env);
  resetBudgetMemory();
  resetUpstashWarning();
  try {
    await fn();
  } finally {
    for (const k of ENV) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
    resetBudgetMemory();
  }
}

test('grensen har standard 50 og kan skrus av med 0 eller off', async () => {
  await withEnv({}, async () => {
    assert.equal(getBudgetLimitNok(), 50);
    process.env.SERVER_DAILY_BUDGET_NOK = '12,5';
    assert.equal(getBudgetLimitNok(), 12.5);
    process.env.SERVER_DAILY_BUDGET_NOK = '0';
    assert.equal(getBudgetLimitNok(), 0);
    process.env.SERVER_DAILY_BUDGET_NOK = 'OFF';
    assert.equal(getBudgetLimitNok(), 0);
    process.env.SERVER_DAILY_BUDGET_NOK = 'tull';
    assert.equal(getBudgetLimitNok(), 50);
  });
});

test('forbruk summeres per UTC-dag og taket slår inn', async () => {
  await withEnv({ SERVER_DAILY_BUDGET_NOK: '1' }, async () => {
    const day1 = Date.UTC(2026, 0, 1, 12);
    await addSpendNok(0.42, day1);
    await addSpendNok(0.38, day1);
    assert.equal(await getSpentNok(day1), 0.8);
    assert.equal(await isBudgetExhausted(day1), false);
    await addSpendNok(0.42, day1);
    assert.equal(await isBudgetExhausted(day1), true);
    assert.deepEqual(await getServerBudgetStatus(day1), { limitNok: 1, spentNok: 1.22 });
    // Ny UTC-dag nullstiller.
    const day2 = Date.UTC(2026, 0, 2, 0, 0, 1);
    assert.notEqual(utcDayKey(day1), utcDayKey(day2));
    assert.equal(await isBudgetExhausted(day2), false);
  });
});

test('avskrudd budsjett registrerer og blokkerer aldri', async () => {
  await withEnv({ SERVER_DAILY_BUDGET_NOK: 'off' }, async () => {
    await addSpendNok(1000);
    assert.equal(await isBudgetExhausted(), false);
  });
});

test('Upstash brukes for budsjett (INCRBY i øre) og feil faller tilbake til minnet', async () => {
  const savedFetch = globalThis.fetch;
  const savedWarn = console.warn;
  const bodies: string[] = [];
  await withEnv(
    {
      SERVER_DAILY_BUDGET_NOK: '5',
      UPSTASH_REDIS_REST_URL: 'https://fake-upstash.example.com',
      UPSTASH_REDIS_REST_TOKEN: 't',
    },
    async () => {
      globalThis.fetch = (async (_u: unknown, init?: RequestInit) => {
        bodies.push(String(init?.body));
        return new Response(JSON.stringify([{ result: 380 }, { result: 1 }]), { status: 200 });
      }) as typeof fetch;
      try {
        await addSpendNok(3.8);
        assert.match(bodies[0], /INCRBY/);
        assert.match(bodies[0], /380/);
        // Redis nede: faller tilbake til minnet.
        console.warn = () => {};
        globalThis.fetch = (async () => {
          throw new Error('nede');
        }) as typeof fetch;
        await addSpendNok(5);
        assert.equal(await isBudgetExhausted(), true);
      } finally {
        globalThis.fetch = savedFetch;
        console.warn = savedWarn;
      }
    }
  );
});

test('brukt opp budsjett: betalt server-nøkkel avvises med norsk melding, uten å kalle leverandør', async () => {
  const savedFetch = globalThis.fetch;
  await withEnv(
    {
      SERVER_DAILY_BUDGET_NOK: '1',
      FAL_KEY: 'fal-server',
      ALLOW_UNPROTECTED_SERVER_KEYS: 'true',
    },
    async () => {
      await addSpendNok(1);
      const urls: string[] = [];
      globalThis.fetch = (async (u: unknown) => {
        urls.push(String(u));
        return new Response('', { status: 200 });
      }) as typeof fetch;
      try {
        const out = await executeServerImageSynthesis({
          masterPrompt: 'a red car',
          negativePrompt: '',
          width: 1024,
          height: 1024,
          seed: 1,
          qualityTier: 'studio_hd',
          apiKeys: {},
        });
        assert.equal(out.ok, false);
        assert.equal(out.errorMessage, BUDGET_EXHAUSTED_MESSAGE);
        assert.match(
          out.errorMessage || '',
          /Dagens budsjett for serverens betalte nøkler er brukt opp/
        );
        assert.equal(out.allowBrowserFallback, false);
        assert.ok(!urls.some((u) => u.includes('fal.run')));
      } finally {
        globalThis.fetch = savedFetch;
      }
    }
  );
});

test('brukerens egen nøkkel omgår budsjettet (kall gjøres og belaster ikke budsjettet)', async () => {
  const savedFetch = globalThis.fetch;
  await withEnv(
    { SERVER_DAILY_BUDGET_NOK: '1', FAL_KEY: 'fal-server', ALLOW_UNPROTECTED_SERVER_KEYS: 'true' },
    async () => {
      await addSpendNok(1);
      const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(2000)]);
      globalThis.fetch = (async (u: unknown) => {
        const url = String(u);
        if (url.includes('huggingface.co/api/spaces')) return new Response('', { status: 200 });
        if (url.startsWith('https://fal.run/'))
          return new Response(JSON.stringify({ images: [{ url: 'https://v3.fal.media/x.png' }] }), {
            status: 200,
          });
        return new Response(png, { status: 200, headers: { 'content-type': 'image/png' } });
      }) as typeof fetch;
      try {
        const out = await executeServerImageSynthesis({
          masterPrompt: 'a red car',
          negativePrompt: '',
          width: 1024,
          height: 1024,
          seed: 1,
          qualityTier: 'studio_hd',
          apiKeys: { falKey: 'min-egen-nokkel' },
        });
        assert.equal(out.ok, true);
        assert.equal(out.paidUsed, true);
        assert.equal(await getSpentNok(), 1);
      } finally {
        globalThis.fetch = savedFetch;
      }
    }
  );
});

test('vellykket betalt kall med server-nøkkel registrerer kostnaden', async () => {
  const savedFetch = globalThis.fetch;
  await withEnv(
    { SERVER_DAILY_BUDGET_NOK: '10', FAL_KEY: 'fal-server', ALLOW_UNPROTECTED_SERVER_KEYS: 'true' },
    async () => {
      const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(2000)]);
      globalThis.fetch = (async (u: unknown) => {
        const url = String(u);
        if (url.includes('huggingface.co/api/spaces')) return new Response('', { status: 200 });
        if (url.startsWith('https://fal.run/'))
          return new Response(JSON.stringify({ images: [{ url: 'https://v3.fal.media/x.png' }] }), {
            status: 200,
          });
        return new Response(png, { status: 200, headers: { 'content-type': 'image/png' } });
      }) as typeof fetch;
      try {
        const out = await executeServerImageSynthesis({
          masterPrompt: 'a red car',
          negativePrompt: '',
          width: 1024,
          height: 1024,
          seed: 1,
          qualityTier: 'studio_hd',
          apiKeys: {},
        });
        assert.equal(out.ok, true);
        assert.equal(await getSpentNok(), 0.38);
      } finally {
        globalThis.fetch = savedFetch;
      }
    }
  );
});
