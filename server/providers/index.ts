import { QUALITY_TIERS } from '../../agents/studio-graph/catalog';
import { QualityTierId } from '../../agents/types';
import { resolveServerKey } from '../auth';
import {
  addSpendNok,
  BUDGET_EXHAUSTED_MESSAGE,
  COST_ESTIMATE_NOK,
  isBudgetExhausted,
} from '../budget';
import { generateViaFalServer } from './fal';
import { generateViaGeminiServer } from './gemini';
import {
  generateViaGradioFluxSpace,
  generateViaGradioKontextEdit,
  generateViaGradioQwenFastEdit,
} from './gradio';
import { generateViaAiHorde } from './horde';
import { generateViaHuggingFaceRouter } from './huggingface';
import { generateViaOpenAIServer } from './openai';
import { generateViaPollinationsServer } from './pollinations';
import type { ProviderAttempt, ServerGenerateInput, ServerGenerateOutput } from './shared';
import { fetchWithTimeout } from './shared';
import { generateViaTogetherServer } from './together';

export type { ProviderAttempt, ServerGenerateInput, ServerGenerateOutput } from './shared';

function isNetworkSandboxBlockedError(msg: string): boolean {
  return /Space metadata could not be loaded|ENOTFOUND|EAI_AGAIN|ECONNREFUSED|EHOSTUNREACH|ENETUNREACH|fetch failed|Failed to fetch/i.test(
    msg
  );
}

async function isServerOutboundSandboxed(): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(
      'https://huggingface.co/api/spaces/black-forest-labs/FLUX.1-schnell',
      { method: 'HEAD' },
      2500
    );
    // Vanlig HTTP-respons betyr at utgående nettverk fungerer (selv ved 4xx/5xx fra tjenesten).
    return false;
  } catch (err) {
    const msg =
      err instanceof Error
        ? `${err.message} ${(err as { cause?: { code?: string } }).cause?.code || ''}`
        : String(err);
    return /ENOTFOUND|EAI_AGAIN|ECONNREFUSED|EHOSTUNREACH|ENETUNREACH|fetch failed/i.test(msg);
  }
}

function computeTierCost(qualityTier: QualityTierId): { nok: number; ore: number } {
  const spec = QUALITY_TIERS[qualityTier] ?? QUALITY_TIERS.free;
  return { nok: spec.costNok, ore: spec.costOre };
}

/**
 * Hoved-orkestrator på serveren: respekterer valgt kvalitetsnivå/leverandør.
 * - Free-tier bruker KUN gratis motorer (ingen skjult bruk av betalte nøkler).
 * - Betalte nivåer bruker betalte nøkler når de er tilgjengelige.
 */
export async function executeServerImageSynthesis(
  input: ServerGenerateInput
): Promise<ServerGenerateOutput> {
  const attempts: ProviderAttempt[] = [];
  const rawKeys = input.apiKeys || {};

  const keys = {
    falKey: rawKeys.falKey?.trim() || resolveServerKey('fal', input.accessPin) || '',
    // HF-token er gratis-kvote (ikke betalt per generering), men serverens env-token
    // låses bak PIN når STUDIO_ACCESS_CODE er aktivert.
    hfToken: rawKeys.hfToken?.trim() || resolveServerKey('hf', input.accessPin) || '',
    togetherKey:
      rawKeys.togetherKey?.trim() ||
      resolveServerKey('together', input.accessPin) ||
      '',
    openaiKey:
      rawKeys.openaiKey?.trim() ||
      resolveServerKey('openai', input.accessPin) ||
      '',
    geminiKey:
      rawKeys.geminiKey?.trim() ||
      resolveServerKey('gemini', input.accessPin) ||
      '',
  };

  // Hvilke betalte nøkler kommer fra serverens miljø (ikke fra brukeren)? Kun disse belastes dagsbudsjettet.
  const serverKeyUsed = {
    falKey: Boolean(keys.falKey) && !rawKeys.falKey?.trim(),
    togetherKey: Boolean(keys.togetherKey) && !rawKeys.togetherKey?.trim(),
    openaiKey: Boolean(keys.openaiKey) && !rawKeys.openaiKey?.trim(),
    geminiKey: Boolean(keys.geminiKey) && !rawKeys.geminiKey?.trim(),
  };
  let budgetBlocked = false;
  if (Object.values(serverKeyUsed).some(Boolean) && (await isBudgetExhausted())) {
    // Dagsbudsjettet er brukt opp: serverens betalte nøkler låses, brukerens egne nøkler og gratis motorer virker.
    for (const name of Object.keys(serverKeyUsed) as Array<keyof typeof serverKeyUsed>) {
      if (serverKeyUsed[name]) {
        keys[name] = '';
        serverKeyUsed[name] = false;
        budgetBlocked = true;
      }
    }
  }

  const tierCost = computeTierCost(input.qualityTier);
  // Konservativt estimat for budsjettet (nivå uten pris, f.eks. gratis + eksplisitt leverandør, får fallback).
  const budgetCostNok = Math.max(
    tierCost.nok > 0 ? tierCost.nok : COST_ESTIMATE_NOK.imageFallback,
    input.referenceImageDataUrl ? COST_ESTIMATE_NOK.imageFallback : 0
  );
  const explicitPaidProvider =
    input.activeProvider === 'fal' ||
    input.activeProvider === 'together' ||
    input.activeProvider === 'openai' ||
    input.activeProvider === 'gemini';
  const wantsPaid = input.qualityTier !== 'free' || explicitPaidProvider;
  const hasPaidKey = Boolean(
    keys.falKey || keys.togetherKey || keys.openaiKey || keys.geminiKey
  );

  if (await isServerOutboundSandboxed()) {
    return {
      ok: false,
      sandboxRestricted: true,
      allowBrowserFallback: true,
      attempts: [
        {
          provider: 'Server Outbound Check',
          ok: false,
          ms: 120,
          error: 'Isolert container-nettverk detektert – bruker direkte nettleser-syntese.',
        },
      ],
      errorMessage: 'Server er nettverksisolert – kjører direkte fra nettleser.',
    };
  }

  const runStep = async (
    label: string,
    paid: boolean,
    fn: () => Promise<string>,
    usesServerKey = false
  ): Promise<ServerGenerateOutput | null> => {
    const t0 = Date.now();
    try {
      const imageUrl = await fn();
      attempts.push({ provider: label, ok: true, ms: Date.now() - t0 });
      if (paid && usesServerKey) await addSpendNok(budgetCostNok);
      return {
        ok: true,
        imageUrl,
        providerUsed: label,
        paidUsed: paid,
        actualCostNok: paid ? tierCost.nok : 0,
        actualCostOre: paid ? tierCost.ore : 0,
        attempts,
      };
    } catch (err) {
      const rawErr =
        err instanceof Error
          ? `${err.message}${
              (err as { cause?: { code?: string; message?: string } }).cause
                ? ` (${
                    (err as { cause?: { code?: string; message?: string } }).cause
                      ?.code ||
                    (err as { cause?: { code?: string; message?: string } }).cause
                      ?.message
                  })`
                : ''
            }`
          : String(err);
      attempts.push({
        provider: label,
        ok: false,
        ms: Date.now() - t0,
        error: rawErr,
      });
      return null;
    }
  };

  // 1. Betalt FAL-sti (kun når nivået/leverandøren faktisk er betalt).
  if (keys.falKey?.trim() && (wantsPaid || input.activeProvider === 'fal')) {
    const falLabel = input.referenceImageDataUrl
      ? wantsPaid
        ? 'fal.ai · FLUX.1 Kontext [Pro] (Bilderedigering)'
        : 'fal.ai · FLUX.1 Kontext (Bilderedigering)'
      : input.selectedModelId === 'fal-ai/ideogram/v3'
        ? 'fal.ai · Ideogram V3'
        : input.selectedModelId === 'fal-ai/recraft-v3'
          ? 'fal.ai · Recraft V3'
          : input.qualityTier === 'draft'
            ? 'fal.ai · FLUX.1 [schnell]'
            : input.qualityTier === 'master_4k'
              ? 'fal.ai · FLUX 1.1 [pro] Ultra (4K)'
              : 'fal.ai · FLUX 1.1 [pro] HD';
    const hit = await runStep(
      falLabel,
      true,
      () => generateViaFalServer(input, keys.falKey!),
      serverKeyUsed.falKey
    );
    if (hit) return hit;
  }

  // Hvis referansebilde er lastet opp i gratismodus -> prøv gratis bilde-til-bilde først,
  // deretter la nettleseren ta over fra brukerens egen IP/kvote.
  if (input.referenceImageDataUrl) {
    const isVercel = Boolean(process.env.VERCEL);

    const hitQwenFast = await runStep(
      'Qwen-Image-Edit Lightning · Ansikts- & Bilderedigering (Gratis)',
      false,
      () =>
        generateViaGradioQwenFastEdit(
          input,
          keys.hfToken,
          isVercel ? 16000 : 28000
        )
    );
    if (hitQwenFast) return hitQwenFast;

    if (!isVercel || keys.hfToken?.trim()) {
      const hitKontextFree = await runStep(
        'FLUX.1 Kontext [Dev] · Bilderedigering (Gratis)',
        false,
        () =>
          generateViaGradioKontextEdit(
            input,
            keys.hfToken,
            isVercel ? 20000 : 40000
          )
      );
      if (hitKontextFree) return hitKontextFree;
    }

    // Serveren har prøvd gratis edit-motorer. La nettleseren fortsette (egen IP + BiRefNet-fallback).
    return {
      ok: false,
      allowBrowserFallback: true,
      attempts,
      errorMessage:
        'Gratis server-redigering er opptatt akkurat nå. Ruter bilderedigering via din nettleser-kvote...',
    };
  }

  if (wantsPaid && keys.togetherKey?.trim()) {
    const hit = await runStep(
      'Together AI · FLUX',
      true,
      () => generateViaTogetherServer(input, keys.togetherKey!),
      serverKeyUsed.togetherKey
    );
    if (hit) return hit;
  }

  if (wantsPaid && keys.openaiKey?.trim()) {
    const hit = await runStep(
      'OpenAI · DALL·E 3 HD',
      true,
      () => generateViaOpenAIServer(input, keys.openaiKey!),
      serverKeyUsed.openaiKey
    );
    if (hit) return hit;
  }

  if (wantsPaid && keys.geminiKey?.trim()) {
    const hit = await runStep(
      'Google Imagen 3',
      true,
      () => generateViaGeminiServer(input, keys.geminiKey!),
      serverKeyUsed.geminiKey
    );
    if (hit) return hit;
  }

  // Hvis bruker har gratis Hugging Face Token (hf_...) eller server har PIN-autorisert HF-token.
  if (keys.hfToken?.trim()) {
    const hit = await runStep('Hugging Face · FLUX.1 [schnell]', false, () =>
      generateViaHuggingFaceRouter(input, keys.hfToken!)
    );
    if (hit) return hit;
  }

  // Hvis brukeren eksplisitt ba om et betalt nivå/leverandør men vi mangler gyldig nøkkel,
  // ikke bruk betalte nøkler "i skjul" og ikke gi misvisende gratis-fallback.
  if (wantsPaid && !hasPaidKey) {
    return {
      ok: false,
      allowBrowserFallback: false,
      actualCostNok: 0,
      actualCostOre: 0,
      attempts,
      ...(budgetBlocked ? { code: 'budget_exceeded' as const } : {}),
      errorMessage: budgetBlocked
        ? BUDGET_EXHAUSTED_MESSAGE
        : 'Betalt nivå er valgt, men ingen gyldig betalt API-nøkkel er tilgjengelig. Legg inn nøkkel i Økonomi & Motorer, eller bytt til Gratis Studio.',
    };
  }

  // 2. EKTE GRATIS AI-MOTORER (Krever INGEN API-nøkkel eller registrering!)
  const isVercel = Boolean(process.env.VERCEL);
  const overallDeadline = Date.now() + (isVercel ? 42000 : 120000);
  const remainingMs = () => overallDeadline - Date.now();

  // 2A: Offisiell Black Forest Labs FLUX.1-schnell (ZeroGPU)
  const hitZeroGpu1 = await runStep(
    'FLUX.1 [schnell] · HuggingFace ZeroGPU (Gratis)',
    false,
    () =>
      generateViaGradioFluxSpace(
        'black-forest-labs/FLUX.1-schnell',
        input,
        keys.hfToken,
        isVercel ? 18000 : 35000
      )
  );
  if (hitZeroGpu1) return hitZeroGpu1;

  // Hvis første nettverkskall feilet pga. isolert container-nettverk (f.eks. Arena E2B sandbox),
  // gi beskjed umiddelbart slik at nettleseren tar over direkte uten å vente!
  if (
    attempts.length > 0 &&
    attempts.every((a) => isNetworkSandboxBlockedError(a.error || ''))
  ) {
    return {
      ok: false,
      sandboxRestricted: true,
      allowBrowserFallback: true,
      attempts,
      errorMessage: 'Server kjører i nettverksisolert sandkasse – ruter direkte via nettleser.',
    };
  }

  // På egen server (uten Vercels 60s grense) prøver vi også sekundær ZeroGPU
  if (!isVercel && remainingMs() > 22000) {
    const hitZeroGpu2 = await runStep(
      'FLUX.1 Merged · HuggingFace ZeroGPU (Gratis)',
      false,
      () =>
        generateViaGradioFluxSpace(
          'multimodalart/FLUX.1-merged',
          input,
          keys.hfToken,
          32000
        )
    );
    if (hitZeroGpu2) return hitZeroGpu2;
  }

  // 2C: Pollinations Flux (kun hvis vi har minst 12s igjen)
  if (!isVercel && remainingMs() > 20000) {
    const hitPollinations = await runStep(
      'Pollinations · FLUX (Gratis)',
      false,
      () => generateViaPollinationsServer(input)
    );
    if (hitPollinations) return hitPollinations;
  }

  // 2D: AI Horde med Flux.1-Schnell / SDXL (innenfor gjenværende tidsbudsjett)
  if (remainingMs() > 14000) {
    const hordeBudget = Math.min(isVercel ? 22000 : 52000, remainingMs() - 2000);
    const hitHorde = await runStep('AI Horde · FLUX/SDXL GPU (Gratis)', false, () =>
      generateViaAiHorde(input, hordeBudget)
    );
    if (hitHorde) return hitHorde;
  }

  const allBlocked = attempts.every((a) =>
    isNetworkSandboxBlockedError(a.error || '')
  );

  // Nettleser-fallback er trygt i gratis-modus. For betalte nivåer tillater vi kun fallback
  // hvis det ikke finnes betalte nøkler (for å unngå skjult gratis-resultat der bruker forventet betalt motor).
  const allowBrowserFallback = wantsPaid ? !hasPaidKey : true;

  return {
    ok: false,
    sandboxRestricted: allBlocked,
    allowBrowserFallback,
    actualCostNok: 0,
    actualCostOre: 0,
    attempts,
    errorMessage: wantsPaid
      ? 'Kunne ikke fullføre betalt generering med tilgjengelige nøkler. Sjekk nøkkel/kvote eller bytt nivå.'
      : 'Alle gratis AI-motorer på serveren er i kø akkurat nå. Prøv igjen eller legg inn gratis HF_TOKEN / FAL_KEY.',
  };
}
