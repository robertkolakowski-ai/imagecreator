/**
 * Dagsbudsjett (UTC) for serverens BETALTE API-nøkler (FAL_KEY, TOGETHER_API_KEY, OPENAI_API_KEY,
 * GEMINI_API_KEY). Brukerens egne nøkler og gratis motorer telles ikke og blokkeres aldri.
 *
 * SERVER_DAILY_BUDGET_NOK: standard 50. "0" eller "off" skrur budsjettet av.
 * Lagring: Upstash (UPSTASH_REDIS_REST_*) når konfigurert, ellers prosessminnet. Beløp lagres
 * som heltall i øre. Ved Upstash-feil brukes minnet (aldri fail closed).
 *
 * Merk: Estimatene er konservative og kostnaden registreres når et betalt kall lykkes.
 * Samtidige forespørsler kan overskride taket med noen få kall (ingen atomisk reservasjon).
 */
import { upstashConfigured, upstashPipeline, warnUpstashOnce } from './kvStore';

export const DEFAULT_DAILY_BUDGET_NOK = 50;

export const BUDGET_EXHAUSTED_MESSAGE =
  'Dagens budsjett for serverens betalte nøkler er brukt opp. Legg inn din egen API-nøkkel i Økonomi & Motorer, bytt til Gratis Studio, eller prøv igjen i morgen (nullstilles ved midnatt UTC).';

/** Konservative kostnadsestimater (NOK) der katalogen ikke har et tall. */
export const COST_ESTIMATE_NOK = {
  /** fal.ai BiRefNet (~2 øre). */
  removeBg: 0.02,
  /** fal.ai LTX-Video (~1,60 kr / 5 sek, jf. VideoStudioView). */
  videoLtx: 1.6,
  /** fal.ai Kling 2.6 Pro (~3,80 kr / 5 sek, jf. VideoStudioView). */
  videoKling: 3.8,
  /** Vision-kritiker (Gemini Flash / gpt-4o-mini): svært billig, men konservativt estimat. */
  critic: 0.05,
  /** Brukes når et betalt bildekall har nivå med kostnad 0 (f.eks. gratisnivå + eksplisitt leverandør). */
  imageFallback: 0.42,
} as const;

/** Dagsgrensen i NOK; 0 betyr avskrudd. */
export function getBudgetLimitNok(): number {
  const raw = process.env.SERVER_DAILY_BUDGET_NOK?.trim().toLowerCase();
  if (raw === undefined || raw === '') return DEFAULT_DAILY_BUDGET_NOK;
  if (raw === 'off' || raw === 'false' || raw === 'av') return 0;
  const n = Number(raw.replace(',', '.'));
  if (!Number.isFinite(n)) return DEFAULT_DAILY_BUDGET_NOK;
  return n > 0 ? n : 0;
}

export function utcDayKey(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

const memorySpentOre = new Map<string, number>();

function memoryGet(day: string): number {
  // Rydd gamle dager.
  for (const k of memorySpentOre.keys()) if (k !== day) memorySpentOre.delete(k);
  return memorySpentOre.get(day) || 0;
}

const redisKey = (day: string) => `imagecreator:budget:${day}`;
const KEY_TTL_MS = 48 * 3600 * 1000;

/** Brukt beløp i dag (NOK). */
export async function getSpentNok(now = Date.now()): Promise<number> {
  const day = utcDayKey(now);
  if (upstashConfigured()) {
    try {
      const [value] = await upstashPipeline([['GET', redisKey(day)]]);
      return (Number(value) || 0) / 100;
    } catch (err) {
      warnUpstashOnce(err);
    }
  }
  return memoryGet(day) / 100;
}

/** Registrer kostnad (NOK) mot dagens budsjett. Kaster aldri. */
export async function addSpendNok(nok: number, now = Date.now()): Promise<void> {
  if (!(nok > 0) || getBudgetLimitNok() === 0) return;
  const ore = Math.ceil(nok * 100);
  const day = utcDayKey(now);
  if (upstashConfigured()) {
    try {
      await upstashPipeline([
        ['INCRBY', redisKey(day), ore],
        ['PEXPIRE', redisKey(day), KEY_TTL_MS],
      ]);
      return;
    } catch (err) {
      warnUpstashOnce(err);
    }
  }
  memorySpentOre.set(day, memoryGet(day) + ore);
}

/** Er dagens tak nådd? (alltid false når budsjettet er avskrudd) */
export async function isBudgetExhausted(now = Date.now()): Promise<boolean> {
  const limit = getBudgetLimitNok();
  if (limit === 0) return false;
  return (await getSpentNok(now)) >= limit;
}

export async function getServerBudgetStatus(
  now = Date.now()
): Promise<{ limitNok: number; spentNok: number }> {
  const spentNok = Number((await getSpentNok(now)).toFixed(2));
  return { limitNok: getBudgetLimitNok(), spentNok };
}

/** Kun for tester. */
export function resetBudgetMemory(): void {
  memorySpentOre.clear();
}
