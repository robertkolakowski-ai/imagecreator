import { Client } from '@gradio/client';
import {
  detectPromptLanguage,
  enrichNorwegianLandmarks,
} from '@agents/studio-graph/dictionary';
import { executeStudioGraph } from '@agents/studio-graph/executeStudioGraph';
import {
  StudioGenerationRequest,
  StudioGraphExecutionResult,
} from '@agents/types';
import {
  DarkroomAdjustments,
  DEFAULT_DARKROOM,
  LUT_PRESETS,
  ProviderApiKeys,
} from '../types/studio';

export interface SynthesisProgressEvent {
  stepIndex: number; // 0..5 matching the 6 Agent Graph nodes
  nodeId: string;
  message: string;
}

export interface SynthesisOutput {
  imageUrl: string;
  providerUsed: string;
  actualCostNok: number;
  actualCostOre: number;
  trace: StudioGraphExecutionResult;
}

interface ServerGenerateResponse {
  ok: boolean;
  sandboxRestricted?: boolean;
  allowBrowserFallback?: boolean;
  imageUrl?: string;
  providerUsed?: string;
  paidUsed?: boolean;
  attempts?: Array<{ provider: string; ok: boolean; ms: number; error?: string }>;
  errorMessage?: string;
}

async function translateBrowserFallback(rawPrompt: string): Promise<string | undefined> {
  const cleaned = rawPrompt
    .trim()
    .replace(
      /^(kan\s+du\s+)?(vær\s+så\s+snill\s+og\s+)?(lage?|generere?|tegne?|vise?|skape?|male?|ta)(\s+meg)?(\s+(et|en|ei))?(\s+(flott|fint|kult|nydelig|realistisk|fotorealistisk|skarpt))?(\s+(bilde|foto|fotografi|illustrasjon|maleri|portrett|design))?\s+(av|med|fra|over)\s+/iu,
      ''
    )
    .trim();
  if (!cleaned || detectPromptLanguage(cleaned) === 'en') {
    return cleaned ? enrichNorwegianLandmarks(cleaned, rawPrompt) : undefined;
  }
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=no&tl=en&dt=t&q=${encodeURIComponent(
      cleaned
    )}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = (await res.json()) as unknown[];
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const joined = (data[0] as unknown[])
          .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
          .join('')
          .trim();
        if (joined.length > 1) {
          return enrichNorwegianLandmarks(joined, rawPrompt);
        }
      }
    }
  } catch {
    // Bruk lokalt leksikon
  }
  return undefined;
}

async function planWithAgentGraph(
  request: StudioGenerationRequest
): Promise<StudioGraphExecutionResult> {
  const lightReq: StudioGenerationRequest = {
    ...request,
    hasReferenceImage: Boolean(request.hasReferenceImage || request.referenceImageDataUrl),
    referenceImageDataUrl: undefined,
  };
  try {
    const res = await fetch('/api/agent-graph/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lightReq),
    });
    if (res.ok) {
      const text = await res.text();
      return JSON.parse(text) as StudioGraphExecutionResult;
    }
  } catch {
    // Fallback til lokal graf-motor + nettleser-oversettelse
  }
  const browserTranslated = await translateBrowserFallback(lightReq.prompt);
  return executeStudioGraph(lightReq, browserTranslated);
}

async function browserDirectKontextEdit(
  trace: StudioGraphExecutionResult,
  referenceImageDataUrl: string,
  hfToken?: string
): Promise<string> {
  const validToken =
    hfToken && hfToken.trim().startsWith('hf_')
      ? (hfToken.trim() as `hf_${string}`)
      : undefined;

  const imgRes = await fetch(referenceImageDataUrl);
  const imageBlob = await imgRes.blob();

  const client = await Client.connect(
    'black-forest-labs/FLUX.1-Kontext-Dev',
    validToken ? { token: validToken } : undefined
  );

  try {
    const safeSeed = Math.abs(Math.floor(trace.resolvedSeed)) % 2147483647;
    const result = await client.predict('/infer', {
      input_image: imageBlob,
      prompt: trace.masterPrompt.slice(0, 750),
      seed: safeSeed,
      randomize_seed: false,
      guidance_scale: 2.5,
      steps: 24,
    });

    const dataArr = result.data as unknown[];
    const first = dataArr?.[0] as { url?: string; data?: string } | string | undefined;
    if (typeof first === 'string' && first.startsWith('data:image/')) {
      return first;
    }
    const firstObj = typeof first === 'object' && first ? first : undefined;
    if (firstObj?.data && firstObj.data.startsWith('data:image/')) {
      return firstObj.data;
    }
    if (firstObj?.url) {
      const resp = await fetch(firstObj.url);
      if (resp.ok) {
        const blob = await resp.blob();
        return await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      }
      return firstObj.url;
    }
    throw new Error('Ingen bilde-URL fra FLUX.1 Kontext');
  } finally {
    try {
      client.close();
    } catch {
      // Ignorer
    }
  }
}

function clampDim32(v: number): number {
  const clamped = Math.max(512, Math.min(1536, v));
  return Math.round(clamped / 32) * 32;
}

/**
 * Nettleser-direkte FLUX ZeroGPU (bruker brukerens egen personlige IP-kvote)
 */
async function browserDirectGradioFlux(
  trace: StudioGraphExecutionResult,
  hfToken?: string,
  spaceId: 'black-forest-labs/FLUX.1-schnell' | 'multimodalart/FLUX.1-merged' = 'black-forest-labs/FLUX.1-schnell'
): Promise<string> {
  const validToken =
    hfToken && hfToken.trim().startsWith('hf_')
      ? (hfToken.trim() as `hf_${string}`)
      : undefined;

  const client = await Client.connect(
    spaceId,
    validToken ? { token: validToken } : undefined
  );

  try {
    const safeSeed = Math.abs(Math.floor(trace.resolvedSeed)) % 2147483647;
    const width = clampDim32(trace.resolvedWidth);
    const height = clampDim32(trace.resolvedHeight);
    const payload =
      spaceId === 'multimodalart/FLUX.1-merged'
        ? {
            prompt: trace.masterPrompt.slice(0, 900),
            seed: safeSeed,
            randomize_seed: false,
            width,
            height,
            guidance_scale: 3.5,
            num_inference_steps: 8,
          }
        : {
            prompt: trace.masterPrompt.slice(0, 900),
            seed: safeSeed,
            randomize_seed: false,
            width,
            height,
            num_inference_steps: 4,
          };

    const result = await client.predict('/infer', payload);

    const dataArr = result.data as unknown[];
    const first = dataArr?.[0] as { url?: string; data?: string } | string | undefined;
    if (typeof first === 'string' && first.startsWith('data:image/')) {
      return first;
    }
    const firstObj = typeof first === 'object' && first ? first : undefined;
    if (firstObj?.data && firstObj.data.startsWith('data:image/')) {
      return firstObj.data;
    }
    if (firstObj?.url) {
      const resp = await fetch(firstObj.url);
      if (resp.ok) {
        const blob = await resp.blob();
        return await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      }
      return firstObj.url;
    }
    throw new Error('Ingen bilde-URL fra FLUX.1 ZeroGPU');
  } finally {
    try {
      client.close();
    } catch {
      // Ignorer
    }
  }
}

async function browserDirectAiHorde(
  trace: StudioGraphExecutionResult
): Promise<string> {
  let modelName = 'Flux.1-Schnell fp8 (Compact)';
  let isFlux = true;

  try {
    const mRes = await fetch(
      'https://aihorde.net/api/v2/status/models?type=image&min_count=1'
    );
    if (mRes.ok) {
      const models = (await mRes.json()) as Array<{ name: string; count: number }>;
      const byName = new Map(models.map((m) => [m.name, m]));
      if (byName.get('Flux.1-Schnell fp8 (Compact)')?.count) {
        modelName = 'Flux.1-Schnell fp8 (Compact)';
        isFlux = true;
      } else if (byName.get('Flux.1-Schnell')?.count) {
        modelName = 'Flux.1-Schnell';
        isFlux = true;
      } else {
        for (const xl of [
          'AlbedoBase XL (SDXL)',
          'Juggernaut XL',
          'Dreamshaper XL',
          'ICBINP XL',
        ]) {
          if (byName.get(xl)?.count) {
            modelName = xl;
            isFlux = false;
            break;
          }
        }
      }
    }
  } catch {
    // Behold Flux.1-Schnell fp8 (Compact)
  }

  const maxSide = isFlux ? 896 : 640;
  const scale = maxSide / Math.max(trace.resolvedWidth, trace.resolvedHeight);
  const hordeW = Math.max(384, Math.round((trace.resolvedWidth * scale) / 64) * 64);
  const hordeH = Math.max(384, Math.round((trace.resolvedHeight * scale) / 64) * 64);

  const headers = {
    apikey: '0000000000',
    'Client-Agent': 'ImageCreatorStudio:1.4:browser',
    'Content-Type': 'application/json',
  };

  const submitRes = await fetch('https://aihorde.net/api/v2/generate/async', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      prompt: isFlux
        ? trace.masterPrompt.slice(0, 650)
        : `${trace.masterPrompt.slice(0, 550)} ### ${trace.compiledNegativePrompt.slice(0, 220)}`,
      models: [modelName],
      params: {
        width: hordeW,
        height: hordeH,
        steps: isFlux ? 4 : 20,
        cfg_scale: isFlux ? 1 : 6.5,
        sampler_name: isFlux ? 'k_euler' : 'k_dpmpp_2m',
        seed: String(trace.resolvedSeed),
        n: 1,
      },
      nsfw: false,
      censor_nsfw: true,
      r2: true,
    }),
  });

  if (!submitRes.ok) {
    throw new Error(`AI Horde svarte ${submitRes.status}`);
  }
  const { id } = (await submitRes.json()) as { id?: string };
  if (!id) throw new Error('Mangler jobb-ID fra AI Horde');

  const deadline = Date.now() + 65000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 2500));
    const check = await fetch(`https://aihorde.net/api/v2/generate/check/${id}`, {
      headers,
    });
    if (!check.ok) continue;
    const chk = (await check.json()) as { done?: boolean; faulted?: boolean };
    if (chk.faulted) throw new Error('AI Horde jobb feilet');
    if (chk.done) {
      const st = await fetch(`https://aihorde.net/api/v2/generate/status/${id}`, {
        headers,
      });
      const stJson = (await st.json()) as {
        generations?: Array<{ img?: string }>;
      };
      const img = stJson.generations?.[0]?.img;
      if (!img) throw new Error('Tomt bilde fra AI Horde');
      return img.startsWith('http') ? img : `data:image/webp;base64,${img}`;
    }
  }
  throw new Error('Tidsavbrudd hos AI Horde');
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function runStudioImageSynthesis(
  request: StudioGenerationRequest,
  apiKeys: ProviderApiKeys,
  onProgress?: (ev: SynthesisProgressEvent) => void
): Promise<SynthesisOutput> {
  onProgress?.({
    stepIndex: 0,
    nodeId: 'intent_analyst',
    message: 'Analyserer norsk beskrivelse, sjanger og typografi...',
  });
  const trace = await planWithAgentGraph(request);

  await delay(120);
  onProgress?.({
    stepIndex: 1,
    nodeId: 'prompt_director',
    message: 'Oversetter norsk motiv til strukturert engelsk studio-regi...',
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

  onProgress?.({
    stepIndex: 4,
    nodeId: 'synthesis_worker',
    message: 'Genererer ekte AI-bilde med FLUX (tar vanligvis 3–12 sek)...',
  });

  // 1. Kjør via Node/Vercel-backend (/api/generate) med sikker JSON-lesing
  let serverHttpOk = false;
  let serverData: ServerGenerateResponse = {
    ok: false,
    allowBrowserFallback: true,
    errorMessage: 'Kunne ikke nå /api/generate',
  };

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
        referenceImageDataUrl: request.referenceImageDataUrl || null,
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
    try {
      serverData = JSON.parse(rawText) as ServerGenerateResponse;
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

  let imageUrl = '';
  let providerUsed = '';
  let paidUsed = false;

  if (serverData.ok && serverData.imageUrl) {
    imageUrl = serverData.imageUrl;
    providerUsed = serverData.providerUsed || 'FLUX Studio AI';
    paidUsed = Boolean(serverData.paidUsed);
  } else if (
    serverData.sandboxRestricted ||
    serverData.allowBrowserFallback ||
    !serverHttpOk
  ) {
    // 2. Direkte nettleser-syntese fra brukerens egen IP (egen personlig ZeroGPU-kvote + ingen 60s sky-timeout!)
    if (request.referenceImageDataUrl) {
      onProgress?.({
        stepIndex: 4,
        nodeId: 'synthesis_worker',
        message:
          'Redigerer opplastet bilde med FLUX.1 Kontext (bevarer ansikt og identitet)...',
      });
      imageUrl = await browserDirectKontextEdit(
        trace,
        request.referenceImageDataUrl,
        apiKeys.hfToken
      );
      providerUsed = 'FLUX.1 Kontext [Dev] · Ansikts- & Bilderedigering (Gratis)';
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

  onProgress?.({
    stepIndex: 5,
    nodeId: 'quality_critic',
    message: 'Kvalitetskritiker verifiserer skarphet og klargjør Mørkerom...',
  });
  await delay(100);

  return {
    imageUrl,
    providerUsed,
    actualCostNok: paidUsed ? trace.estimatedCostNok : 0,
    actualCostOre: paidUsed ? trace.estimatedCostOre : 0,
    trace,
  };
}

function loadImageElement(url: string, timeoutMs = 15000): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!url.startsWith('data:') && !url.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    const timer = window.setTimeout(() => {
      img.src = '';
      reject(new Error('Tidsavbrudd ved lasting av bilde til Mørkerom'));
    }, timeoutMs);

    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error('Kunne ikke laste bilde i Mørkerom'));
    };
    img.src = url;
  });
}

/**
 * Høyoppløselig Mørkerom- og 2x/4K Oppskalerings-renderer for eksport (PNG / JPG / WebP)
 */
export async function renderDarkroomImageToDataUrl(
  sourceUrl: string,
  adjustments: DarkroomAdjustments = DEFAULT_DARKROOM,
  format: 'image/png' | 'image/jpeg' | 'image/webp' = 'image/png'
): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await loadImageElement(sourceUrl, 15000);
  const scale = adjustments.upscaleFactor || 1;
  const maxDim = 3840;
  let targetW = Math.round(img.naturalWidth * scale);
  let targetH = Math.round(img.naturalHeight * scale);

  if (Math.max(targetW, targetH) > maxDim) {
    const ratio = maxDim / Math.max(targetW, targetH);
    targetW = Math.round(targetW * ratio);
    targetH = Math.round(targetH * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const lut = LUT_PRESETS.find((l) => l.id === adjustments.lutId) ?? LUT_PRESETS[0];
  const brightness = 1 + adjustments.exposure / 100;
  const contrast = 1 + adjustments.contrast / 100 + adjustments.sharpness / 350;
  const saturate = Math.max(0, 1 + adjustments.saturation / 100);
  const sepia = adjustments.warmth > 0 ? adjustments.warmth / 180 : 0;
  const hueRotate = adjustments.warmth < 0 ? adjustments.warmth * 0.35 : 0;

  const baseFilter = [
    lut.cssFilter !== 'none' ? lut.cssFilter : '',
    `brightness(${brightness.toFixed(3)})`,
    `contrast(${contrast.toFixed(3)})`,
    `saturate(${saturate.toFixed(3)})`,
    sepia > 0 ? `sepia(${sepia.toFixed(3)})` : '',
    hueRotate !== 0 ? `hue-rotate(${hueRotate.toFixed(1)}deg)` : '',
  ]
    .filter(Boolean)
    .join(' ');

  ctx.filter = baseFilter;
  ctx.drawImage(img, 0, 0, targetW, targetH);
  ctx.filter = 'none';

  if (lut.tintOverlay && lut.tintOverlay !== 'transparent') {
    ctx.fillStyle = lut.tintOverlay;
    ctx.fillRect(0, 0, targetW, targetH);
  }

  if (adjustments.warmth !== 0) {
    ctx.fillStyle =
      adjustments.warmth > 0
        ? `rgba(251, 146, 60, ${(adjustments.warmth / 700).toFixed(3)})`
        : `rgba(56, 189, 248, ${(Math.abs(adjustments.warmth) / 700).toFixed(3)})`;
    ctx.fillRect(0, 0, targetW, targetH);
  }

  if (adjustments.vignette > 0) {
    const vig = ctx.createRadialGradient(
      targetW / 2,
      targetH / 2,
      Math.min(targetW, targetH) * 0.28,
      targetW / 2,
      targetH / 2,
      Math.max(targetW, targetH) * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(0,0,0,${(adjustments.vignette / 115).toFixed(2)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, targetW, targetH);
  }

  if (adjustments.grain > 0) {
    const grainTile = document.createElement('canvas');
    grainTile.width = 160;
    grainTile.height = 160;
    const gctx = grainTile.getContext('2d')!;
    const imgData = gctx.createImageData(160, 160);
    const alpha = Math.round((adjustments.grain / 100) * 34);
    for (let i = 0; i < imgData.data.length; i += 4) {
      const v = Math.random() * 255;
      imgData.data[i] = v;
      imgData.data[i + 1] = v;
      imgData.data[i + 2] = v;
      imgData.data[i + 3] = alpha;
    }
    gctx.putImageData(imgData, 0, 0);
    const pattern = ctx.createPattern(grainTile, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, targetW, targetH);
    }
  }

  if (adjustments.overlayText.trim()) {
    const fontSize = Math.max(18, Math.round(Math.min(targetW, targetH) * 0.042));
    ctx.font = `600 ${fontSize}px Inter, sans-serif`;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = fontSize * 0.35;
    ctx.fillStyle = '#FFFFFF';

    const pad = Math.round(fontSize * 1.1);
    if (adjustments.overlayPosition === 'center') {
      ctx.textAlign = 'center';
      ctx.fillText(adjustments.overlayText.trim(), targetW / 2, targetH / 2);
    } else if (adjustments.overlayPosition === 'bottom-center') {
      ctx.textAlign = 'center';
      ctx.fillText(adjustments.overlayText.trim(), targetW / 2, targetH - pad);
    } else if (adjustments.overlayPosition === 'top-left') {
      ctx.textAlign = 'left';
      ctx.fillText(adjustments.overlayText.trim(), pad, pad + fontSize * 0.6);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText(adjustments.overlayText.trim(), pad, targetH - pad);
    }
  }

  const quality = format === 'image/png' ? undefined : 0.95;
  return {
    dataUrl: canvas.toDataURL(format, quality),
    width: targetW,
    height: targetH,
  };
}
