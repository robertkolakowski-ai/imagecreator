import { StudioGraphExecutionResult, StudioGenerationRequest } from '@agents/types';
import { ProviderApiKeys } from '../../types/studio';
import {
  StudioApiError,
  apiErrorFromResponse,
  isFinalApiError,
  safeParseJson,
} from '../studioApiError';
import { ServerGenerateResponse } from './types';
import { loadImgElement } from './utils';

export async function compressReferenceImageForServer(src: string, maxDim = 1536): Promise<string> {
  if (!src) return src;
  // Already-small data URLs can pass through.
  if (src.startsWith('data:') && src.length < 1_500_000) {
    return src;
  }

  const img = await loadImgElement(src);
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const width = Math.max(64, Math.round((img.naturalWidth || maxDim) * scale));
  const height = Math.max(64, Math.round((img.naturalHeight || maxDim) * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;
  ctx.drawImage(img, 0, 0, width, height);
  // JPEG keeps payload much smaller for photos; good enough for edit/reference use.
  return canvas.toDataURL('image/jpeg', 0.9);
}

/**
 * Kjør via Node/Vercel-backend (/api/generate). Endelige serverfeil (429, 400, 401/403, budsjett)
 * kastes; øvrige feil gir et svar som lar kalleren falle tilbake til nettleser-direkte syntese.
 */
export async function requestServerGeneration(
  request: StudioGenerationRequest,
  apiKeys: ProviderApiKeys,
  trace: StudioGraphExecutionResult
): Promise<{ serverData: ServerGenerateResponse; serverHttpOk: boolean }> {
  // 1. Kjør via Node/Vercel-backend (/api/generate) med sikker JSON-lesing
  let serverHttpOk = false;
  let finalServerError: StudioApiError | null = null;
  let serverData: ServerGenerateResponse = {
    ok: false,
    allowBrowserFallback: true,
    errorMessage: 'Kunne ikke nå /api/generate',
  };

  // Komprimer referansebilde før serverkall (Vercel har lavere body-grense enn lokal Express).
  let referenceImageForServer: string | null = request.referenceImageDataUrl || null;
  if (referenceImageForServer) {
    try {
      referenceImageForServer = await compressReferenceImageForServer(referenceImageForServer);
    } catch {
      // Bruk original hvis komprimering feiler
      referenceImageForServer = request.referenceImageDataUrl || null;
    }
  }

  try {
    const serverRes = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        masterPrompt: trace.masterPrompt,
        negativePrompt: trace.compiledNegativePrompt,
        width: trace.resolvedWidth,
        height: trace.resolvedHeight,
        seed: trace.resolvedSeed,
        qualityTier: request.qualityTier,
        selectedModelId: trace.selectedModelId,
        referenceImageDataUrl: referenceImageForServer,
        activeProvider: apiKeys.activeProvider,
        accessPin: apiKeys.accessPin,
        apiKeys: {
          falKey: apiKeys.falKey,
          hfToken: apiKeys.hfToken,
          togetherKey: apiKeys.togetherKey,
          openaiKey: apiKeys.openaiKey,
          geminiKey: apiKeys.geminiKey,
        },
      }),
    });

    serverHttpOk = serverRes.ok;
    const rawText = await serverRes.text();
    const parsedBody = safeParseJson(rawText);
    if (!serverRes.ok) {
      const apiErr = apiErrorFromResponse(serverRes, parsedBody, '/api/generate');
      // 429, 400, 401/403 og budsjett er endelige svar fra serveren: aldri omgå dem med direkte leverandørkall.
      if (isFinalApiError(apiErr)) finalServerError = apiErr;
    }
    try {
      if (parsedBody === undefined) throw new Error('not json');
      serverData = parsedBody as ServerGenerateResponse;
    } catch {
      // Hvis sky-gateway (f.eks. Vercel 504/500) returnerte ren tekst fremfor JSON:
      // unngå krasj og ruter sømløst videre til nettleser-direkte FLUX!
      serverData = {
        ok: false,
        allowBrowserFallback: true,
        errorMessage: `Sky-endepunkt svarte HTTP ${serverRes.status}`,
      };
    }
  } catch {
    serverData = {
      ok: false,
      allowBrowserFallback: true,
      errorMessage: 'Nettverksavbrudd mot /api/generate',
    };
  }

  if (finalServerError) throw finalServerError;
  if (
    !serverData.ok &&
    serverData.allowBrowserFallback === false &&
    serverData.errorMessage &&
    (serverData.code === 'budget_exceeded' || /budsjett/i.test(serverData.errorMessage))
  ) {
    throw new StudioApiError({
      status: 200,
      code: 'budget_exceeded',
      errorMessage: serverData.errorMessage,
      endpoint: '/api/generate',
    });
  }

  return { serverData, serverHttpOk };
}
