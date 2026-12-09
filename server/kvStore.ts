/**
 * Delt nøkkel/verdi-lag for rate limiting og dagsbudsjett.
 *
 * - Når UPSTASH_REDIS_REST_URL og UPSTASH_REDIS_REST_TOKEN er satt, brukes Upstash Redis
 *   via REST (fetch), slik at grenser holder på tvers av serverless-instanser.
 * - Ved Upstash-feil eller når det ikke er konfigurert, faller kallerne tilbake til minnet
 *   (aldri "fail closed" ved Redis-nedetid). Første feil logges én gang.
 */

const UPSTASH_TIMEOUT_MS = 800;

export type WindowCount = { count: number; ttlMs: number };

export function getUpstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return { url, token };
}

export function upstashConfigured(): boolean {
  return getUpstashConfig() !== null;
}

let warned = false;

/** Logger første Upstash-feil én gang (ikke spam i loggen ved vedvarende nedetid). */
export function warnUpstashOnce(err: unknown): void {
  if (warned) return;
  warned = true;
  const msg = err instanceof Error ? err.message : String(err);
  console.warn(
    `[kvStore] Upstash utilgjengelig (${msg}). Faller tilbake til minnebasert lagring (best effort).`
  );
}

/** Kun for tester. */
export function resetUpstashWarning(): void {
  warned = false;
}

type PipelineItem = { result?: unknown; error?: string };

/** Kjører en Upstash REST-pipeline. Kaster ved nettverksfeil, timeout, HTTP-feil eller kommandofeil. */
export async function upstashPipeline(
  commands: Array<Array<string | number>>,
  timeoutMs = UPSTASH_TIMEOUT_MS
): Promise<unknown[]> {
  const cfg = getUpstashConfig();
  if (!cfg) throw new Error('Upstash er ikke konfigurert');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commands),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
    const data = (await res.json()) as PipelineItem[];
    if (!Array.isArray(data) || data.length !== commands.length) {
      throw new Error('Uventet svar fra Upstash');
    }
    for (const item of data) {
      if (item && typeof item.error === 'string') throw new Error(`Upstash: ${item.error}`);
    }
    return data.map((item) => item?.result);
  } finally {
    clearTimeout(timer);
  }
}

/** Fast vindu: øk telleren og sett utløp første gang nøkkelen opprettes. */
export async function upstashIncrWindow(key: string, windowMs: number): Promise<WindowCount> {
  const [count, , pttl] = await upstashPipeline([
    ['INCR', key],
    ['PEXPIRE', key, windowMs, 'NX'],
    ['PTTL', key],
  ]);
  let ttlMs = Number(pttl);
  if (!Number.isFinite(ttlMs) || ttlMs < 0) {
    // Nøkkel uten utløp (f.eks. eldre Redis uten NX-støtte): sett utløp eksplisitt.
    await upstashPipeline([['PEXPIRE', key, windowMs]]);
    ttlMs = windowMs;
  }
  return { count: Number(count), ttlMs };
}

/** Les teller og gjenstående levetid uten å endre noe. */
export async function upstashPeekWindow(key: string): Promise<WindowCount> {
  const [value, pttl] = await upstashPipeline([
    ['GET', key],
    ['PTTL', key],
  ]);
  const ttl = Number(pttl);
  return { count: Number(value) || 0, ttlMs: Number.isFinite(ttl) && ttl > 0 ? ttl : 0 };
}
