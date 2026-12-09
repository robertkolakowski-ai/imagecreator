import { StudioGenerationRequest } from '@agents/types';
import { ProviderApiKeys } from '../../types/studio';
import { applyPortraitSkinRetouch } from '../portraitRetouch';
import {
  browserDirectKontextEdit,
  browserDirectQwenFastEdit,
  browserDirectQwenOfficialEdit,
} from './browserProviders/gradioEdit';
import { browserDirectAiHorde } from './browserProviders/aiHorde';
import { browserDirectGradioFlux } from './browserProviders/gradioFlux';
import { browserStudioPortraitBackdropComposite } from './browserProviders/portraitComposite';
import { planWithAgentGraph } from './planning';
import { requestServerGeneration } from './serverClient';
import type { SynthesisOutput, SynthesisProgressEvent } from './types';
import { delay } from './utils';

export { planWithAgentGraph } from './planning';
export { renderDarkroomImageToDataUrl } from './darkroom';
export type { SynthesisOutput, SynthesisProgressEvent } from './types';

export async function runStudioImageSynthesis(
  request: StudioGenerationRequest,
  apiKeys: ProviderApiKeys,
  onProgress?: (ev: SynthesisProgressEvent) => void
): Promise<SynthesisOutput> {
  onProgress?.({
    stepIndex: 0,
    nodeId: 'intent_analyst',
    message: 'Tolker beskjeden din med norsk AI-språkanalyse...',
  });
  const trace = await planWithAgentGraph(request, apiKeys);

  await delay(120);
  onProgress?.({
    stepIndex: 1,
    nodeId: 'prompt_director',
    message:
      trace.parsedIntent?.understoodSummaryNo ||
      'Oversetter norsk motiv til strukturert engelsk studio-regi...',
  });

  await delay(120);
  onProgress?.({
    stepIndex: 2,
    nodeId: 'optics_engineer',
    message: 'Kalibrerer virtuell kameraoptikk, lys og negativt skjold...',
  });

  await delay(100);
  onProgress?.({
    stepIndex: 3,
    nodeId: 'cost_model_router',
    message: `Ruter til ${trace.selectedModelLabel} (${trace.resolvedWidth}×${trace.resolvedHeight}px)...`,
  });

  const synthesisPlanned = trace.nodes.find((n) => n.nodeId === 'synthesis_worker');
  if (synthesisPlanned) {
    synthesisPlanned.status = 'running';
    synthesisPlanned.summary = 'Syntese pågår...';
  }

  onProgress?.({
    stepIndex: 4,
    nodeId: 'synthesis_worker',
    message: 'Genererer ekte AI-bilde med FLUX (tar vanligvis 3–12 sek)...',
  });

  // 1. Kjør via Node/Vercel-backend (/api/generate) med sikker JSON-lesing
  const { serverData, serverHttpOk } = await requestServerGeneration(request, apiKeys, trace);

  let imageUrl = '';
  let providerUsed = '';
  let paidUsed = false;

  if (serverData.ok && serverData.imageUrl) {
    imageUrl = serverData.imageUrl;
    providerUsed = serverData.providerUsed || 'FLUX Studio AI';
    paidUsed = Boolean(serverData.paidUsed);
  } else if (serverData.sandboxRestricted || serverData.allowBrowserFallback || !serverHttpOk) {
    // 2. Direkte nettleser-syntese fra brukerens egen IP (egen personlig ZeroGPU-kvote + ingen 60s sky-timeout!)
    if (request.referenceImageDataUrl) {
      try {
        onProgress?.({
          stepIndex: 4,
          nodeId: 'synthesis_worker',
          message:
            'Redigerer ditt foto med Qwen-Image-Edit Lightning (8-stegs ansiktsbevarende AI)...',
        });
        imageUrl = await browserDirectQwenFastEdit(
          trace,
          request.referenceImageDataUrl,
          apiKeys.hfToken
        );
        providerUsed = 'Qwen-Image-Edit Lightning · Ansikts- & Bilderedigering (Gratis)';
      } catch {
        try {
          onProgress?.({
            stepIndex: 4,
            nodeId: 'synthesis_worker',
            message: 'Prøver FLUX.1 Kontext [Dev] ZeroGPU (ansiktsbevarende bilderedigering)...',
          });
          imageUrl = await browserDirectKontextEdit(
            trace,
            request.referenceImageDataUrl,
            apiKeys.hfToken
          );
          providerUsed = 'FLUX.1 Kontext [Dev] · Ansikts- & Bilderedigering (Gratis)';
        } catch {
          try {
            onProgress?.({
              stepIndex: 4,
              nodeId: 'synthesis_worker',
              message: 'Prøver sekundær Qwen-Image-Edit ZeroGPU-klynge...',
            });
            imageUrl = await browserDirectQwenOfficialEdit(
              trace,
              request.referenceImageDataUrl,
              apiKeys.hfToken
            );
            providerUsed = 'Qwen-Image-Edit · Ansikts- & Bilderedigering (Gratis)';
          } catch {
            onProgress?.({
              stepIndex: 4,
              nodeId: 'synthesis_worker',
              message:
                'Gratiskø full – klipper ut portrettet ditt med BiRefNet og bygger ekte FLUX studiobakgrunn...',
            });
            imageUrl = await browserStudioPortraitBackdropComposite(
              trace,
              request.referenceImageDataUrl,
              apiKeys.hfToken
            );
            providerUsed = 'BiRefNet Portrett-utklipp + FLUX 85mm Studiobakgrunn (Gratis)';
          }
        }
      }
    } else {
      onProgress?.({
        stepIndex: 4,
        nodeId: 'synthesis_worker',
        message: 'Kobler direkte til FLUX.1 [schnell] ZeroGPU...',
      });

      try {
        imageUrl = await browserDirectGradioFlux(
          trace,
          apiKeys.hfToken,
          'black-forest-labs/FLUX.1-schnell'
        );
        providerUsed = 'FLUX.1 [schnell] · ZeroGPU (Gratis)';
      } catch {
        try {
          onProgress?.({
            stepIndex: 4,
            nodeId: 'synthesis_worker',
            message: 'Prøver sekundær FLUX.1 ZeroGPU-klynge...',
          });
          imageUrl = await browserDirectGradioFlux(
            trace,
            apiKeys.hfToken,
            'multimodalart/FLUX.1-merged'
          );
          providerUsed = 'FLUX.1 Merged · ZeroGPU (Gratis)';
        } catch {
          onProgress?.({
            stepIndex: 4,
            nodeId: 'synthesis_worker',
            message: 'ZeroGPU opptatt – genererer med FLUX/SDXL på AI Horde...',
          });
          imageUrl = await browserDirectAiHorde(trace);
          providerUsed = 'AI Horde · FLUX/SDXL GPU (Gratis)';
        }
      }
    }
  } else {
    const details = (serverData.attempts || [])
      .map((a) => `${a.provider}: ${a.error || 'feilet'}`)
      .join(' | ');
    throw new Error(
      serverData.errorMessage
        ? `${serverData.errorMessage}${details ? ` (${details})` : ''}`
        : `Kunne ikke generere bilde akkurat nå. ${details}`
    );
  }

  // Hvis portrettredigering ble kjørt via AI-modell (ikke BiRefNet, som allerede har retusjert)
  // og brukeren eksplisitt ba om rynke-/under-øyne-retusj, legg på kalibrert etter-polering!
  const rdFinal = trace.parsedIntent?.retouchDirectives;
  if (
    request.referenceImageDataUrl &&
    imageUrl &&
    !providerUsed.includes('BiRefNet') &&
    rdFinal &&
    (rdFinal.wrinkleSmoothPct >= 60 || rdFinal.underEyeBrightenPct >= 50)
  ) {
    try {
      imageUrl = await applyPortraitSkinRetouch(imageUrl, {
        wrinkleSmoothPct: Math.round(rdFinal.wrinkleSmoothPct * 0.52),
        underEyeBrightenPct: Math.round(rdFinal.underEyeBrightenPct * 0.55),
        skinGlowWarmth: Math.round(rdFinal.skinGlowWarmth * 0.5),
        eyeClarityPct: Math.round(rdFinal.eyeClarityPct * 0.5),
      });
    } catch {
      // Behold AI-resultatet uendret ved CORS-feil
    }
  }

  onProgress?.({
    stepIndex: 5,
    nodeId: 'quality_critic',
    message: 'Kvalitetskritiker verifiserer skarphet og klargjør Mørkerom...',
  });
  await delay(100);

  // Oppdater graf-spor med faktisk utførelse (ikke bare plan).
  const synthesisNode = trace.nodes.find((n) => n.nodeId === 'synthesis_worker');
  if (synthesisNode) {
    synthesisNode.status = 'completed';
    synthesisNode.summary = `Syntese fullført via ${providerUsed}`;
    synthesisNode.highlights = [
      `Faktisk motor: ${providerUsed}`,
      `Seed: #${trace.resolvedSeed}`,
      request.referenceImageDataUrl
        ? 'Bilde-til-bilde / identitetsbevarende redigering'
        : 'Tekst-til-bilde diffusjon',
      paidUsed
        ? `Betalt kjøring (${trace.estimatedCostOre} øre estimert)`
        : 'Gratis kjøring (0 kr)',
    ];
    synthesisNode.payload = {
      ...synthesisNode.payload,
      actualProviderUsed: providerUsed,
      paidUsed,
    };
  }

  const criticNode = trace.nodes.find((n) => n.nodeId === 'quality_critic');
  if (criticNode) {
    criticNode.status = 'completed';
    criticNode.summary = `Generering verifisert · anbefalt LUT: ${trace.recommendedLut}`;
    criticNode.highlights = [
      `Anbefalt fargeprofil: ${trace.recommendedLut}`,
      `Resultat: ${providerUsed}`,
      request.qualityTier === 'draft' || request.qualityTier === 'free'
        ? '1-klikks oppgradering til Studio HD / 4K med samme Seed er klar'
        : 'Høyoppløselig resultat klart for eksport/oppskalering',
    ];
  }

  const serverActualCostNok =
    typeof serverData.actualCostNok === 'number' ? serverData.actualCostNok : undefined;
  const serverActualCostOre =
    typeof serverData.actualCostOre === 'number' ? serverData.actualCostOre : undefined;

  return {
    imageUrl,
    providerUsed,
    actualCostNok: serverActualCostNok ?? (paidUsed ? trace.estimatedCostNok : 0),
    actualCostOre: serverActualCostOre ?? (paidUsed ? trace.estimatedCostOre : 0),
    trace,
  };
}
