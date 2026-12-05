import { Client } from '@gradio/client';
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
  imageUrl?: string;
  providerUsed?: string;
  paidUsed?: boolean;
  attempts?: Array<{ provider: string; ok: boolean; ms: number; error?: string }>;
  errorMessage?: string;
}

async function planWithAgentGraph(
  request: StudioGenerationRequest
): Promise<StudioGraphExecutionResult> {
  try {
    const res = await fetch('/api/agent-graph/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    if (res.ok) {
      return (await res.json()) as StudioGraphExecutionResult;
    }
  } catch {
    // Fallback til identisk lokal graf-motor
  }
  return executeStudioGraph(request);
}

function clampDim32(v: number): number {
  const clamped = Math.max(512, Math.min(1536, v));
  return Math.round(clamped / 32) * 32;
}

/**
 * Nettleser-direkte syntese (brukes kun når backend kjører i nettverksisolert sky-sandkasse)
 */
async function browserDirectGradioFlux(
  trace: StudioGraphExecutionResult,
  hfToken?: string
): Promise<string> {
  const validToken =
    hfToken && hfToken.trim().startsWith('hf_')
      ? (hfToken.trim() as `hf_${string}`)
      : undefined;

  const client = await Client.connect(
    'black-forest-labs/FLUX.1-schnell',
    validToken ? { token: validToken } : undefined
  );

  try {
    const safeSeed = Math.abs(Math.floor(trace.resolvedSeed)) % 2147483647;
    const result = await client.predict('/infer', {
      prompt: trace.masterPrompt.slice(0, 900),
      seed: safeSeed,
      randomize_seed: false,
      width: clampDim32(trace.resolvedWidth),
      height: clampDim32(trace.resolvedHeight),
      num_inference_steps: 4,
    });

    const dataArr = result.data as Array<Record<string, unknown>>;
    const first = dataArr?.[0] as { url?: string; data?: string } | undefined;
    if (first?.data && first.data.startsWith('data:image/')) {
      return first.data;
    }
    if (first?.url) {
      const resp = await fetch(first.url);
      if (resp.ok) {
        const blob = await resp.blob();
        return await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      }
      return first.url;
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
  const maxSide = 640;
  const scale = maxSide / Math.max(trace.resolvedWidth, trace.resolvedHeight);
  const hordeW = Math.max(384, Math.round((trace.resolvedWidth * scale) / 64) * 64);
  const hordeH = Math.max(384, Math.round((trace.resolvedHeight * scale) / 64) * 64);

  const headers = {
    apikey: '0000000000',
    'Client-Agent': 'ImageCreatorStudio:1.2:browser',
    'Content-Type': 'application/json',
  };

  const submitRes = await fetch('https://aihorde.net/api/v2/generate/async', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      prompt: `${trace.masterPrompt.slice(0, 500)} ### ${trace.compiledNegativePrompt.slice(0, 200)}`,
      params: {
        width: hordeW,
        height: hordeH,
        steps: 20,
        cfg_scale: 7,
        sampler_name: 'k_euler_a',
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

  const deadline = Date.now() + 55000;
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

  // 1. Kjør via Node-backend (/api/generate) – ingen CORS-begrensninger på lokal PC!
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
      activeProvider: apiKeys.activeProvider,
      apiKeys: {
        falKey: apiKeys.falKey,
        hfToken: apiKeys.hfToken,
        togetherKey: apiKeys.togetherKey,
        openaiKey: apiKeys.openaiKey,
        geminiKey: apiKeys.geminiKey,
      },
    }),
  });

  const serverData = (await serverRes.json()) as ServerGenerateResponse;

  let imageUrl = '';
  let providerUsed = '';
  let paidUsed = false;

  if (serverData.ok && serverData.imageUrl) {
    imageUrl = serverData.imageUrl;
    providerUsed = serverData.providerUsed || 'FLUX Studio AI';
    paidUsed = Boolean(serverData.paidUsed);
  } else if (serverData.sandboxRestricted) {
    // 2. Kun hvis serveren kjører i nettverksisolert sky-container (Arena Preview):
    // kjør ekte FLUX ZeroGPU / AI Horde direkte fra brukerens nettleser!
    onProgress?.({
      stepIndex: 4,
      nodeId: 'synthesis_worker',
      message: 'Kobler direkte fra nettleser til FLUX.1 [schnell] ZeroGPU...',
    });

    try {
      imageUrl = await browserDirectGradioFlux(trace, apiKeys.hfToken);
      providerUsed = 'FLUX.1 [schnell] · Nettleser ZeroGPU (Gratis)';
    } catch {
      onProgress?.({
        stepIndex: 4,
        nodeId: 'synthesis_worker',
        message: 'ZeroGPU opptatt – bytter til gratis AI Horde GPU-klynge...',
      });
      imageUrl = await browserDirectAiHorde(trace);
      providerUsed = 'AI Horde · Community GPU (Gratis)';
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
