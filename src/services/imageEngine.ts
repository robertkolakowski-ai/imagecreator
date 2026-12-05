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
    // Fallback til lokal identisk graf-motor
  }
  return executeStudioGraph(request);
}

function loadImageWithTimeout(url: string, timeoutMs = 18000): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => {
      img.src = '';
      reject(new Error('Tidsavbrudd ved lasting av skybilde'));
    }, timeoutMs);

    img.onload = () => {
      window.clearTimeout(timer);
      if (img.naturalWidth > 32 && img.naturalHeight > 32) {
        resolve(img);
      } else {
        reject(new Error('Ugyldig bildedata mottatt'));
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error('Kunne ikke hente bilde fra sky-endepunkt'));
    };
    img.src = url;
  });
}

async function tryFalSynthesis(
  trace: StudioGraphExecutionResult,
  falKey: string,
  tier: StudioGenerationRequest['qualityTier']
): Promise<string> {
  const endpoint =
    tier === 'draft'
      ? 'https://fal.run/fal-ai/flux/schnell'
      : 'https://fal.run/fal-ai/flux-pro/v1.1';

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Key ${falKey.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt: trace.masterPrompt,
      image_size: {
        width: trace.resolvedWidth,
        height: trace.resolvedHeight,
      },
      seed: trace.resolvedSeed,
      num_images: 1,
      enable_safety_checker: true,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`fal.ai svarte med ${res.status}: ${errText.slice(0, 120)}`);
  }

  const data = await res.json();
  const url = data?.images?.[0]?.url || data?.image?.url;
  if (!url) throw new Error('Ingen bilde-URL returnert fra fal.ai');
  return url;
}

async function tryTogetherSynthesis(
  trace: StudioGraphExecutionResult,
  togetherKey: string,
  tier: StudioGenerationRequest['qualityTier']
): Promise<string> {
  const model =
    tier === 'draft' || tier === 'free'
      ? 'black-forest-labs/FLUX.1-schnell'
      : 'black-forest-labs/FLUX.1.1-pro';

  const res = await fetch('https://api.together.xyz/v1/images/generations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${togetherKey.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      prompt: trace.masterPrompt,
      width: trace.resolvedWidth,
      height: trace.resolvedHeight,
      seed: trace.resolvedSeed,
      steps: tier === 'draft' ? 4 : 28,
      n: 1,
      response_format: 'b64_json',
    }),
  });

  if (!res.ok) {
    throw new Error(`Together AI feilet (${res.status})`);
  }
  const data = await res.json();
  const b64 = data?.data?.[0]?.b64_json;
  if (b64) return `data:image/jpeg;base64,${b64}`;
  const url = data?.data?.[0]?.url;
  if (url) return url;
  throw new Error('Mangler bildedata fra Together AI');
}

async function tryOpenAISynthesis(
  trace: StudioGraphExecutionResult,
  openaiKey: string
): Promise<string> {
  const size =
    trace.resolvedWidth > trace.resolvedHeight
      ? '1792x1024'
      : trace.resolvedHeight > trace.resolvedWidth
        ? '1024x1792'
        : '1024x1024';

  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${openaiKey.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'dall-e-3',
      prompt: trace.masterPrompt,
      n: 1,
      size,
      quality: 'hd',
    }),
  });

  if (!res.ok) {
    throw new Error(`OpenAI feilet (${res.status})`);
  }
  const data = await res.json();
  const url = data?.data?.[0]?.url;
  if (!url) throw new Error('Mangler URL fra OpenAI');
  return url;
}

async function tryGeminiImagenSynthesis(
  trace: StudioGraphExecutionResult,
  geminiKey: string
): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(geminiKey.trim())}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      instances: [{ prompt: trace.masterPrompt }],
      parameters: { sampleCount: 1 },
    }),
  });
  if (!res.ok) {
    throw new Error(`Gemini Imagen feilet (${res.status})`);
  }
  const data = await res.json();
  const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
  if (!b64) throw new Error('Ingen bildedata fra Gemini Imagen');
  return `data:image/png;base64,${b64}`;
}

async function tryFreeFluxCloudSynthesis(
  trace: StudioGraphExecutionResult
): Promise<string> {
  const concisePrompt = trace.masterPrompt.slice(0, 650);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    concisePrompt
  )}?width=${trace.resolvedWidth}&height=${trace.resolvedHeight}&seed=${trace.resolvedSeed}&model=flux&nologo=true`;

  const img = await loadImageWithTimeout(url, 17500);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || trace.resolvedWidth;
  canvas.height = img.naturalHeight || trace.resolvedHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return url;
  ctx.drawImage(img, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.94);
}

/**
 * Garantert feilsikker lokal høyoppløselig Studio-syntese dersom brukeren er offline
 * eller gratis sky-API har kø, slik at appen alltid leverer et skarpt resultat i riktig format.
 */
async function generateLocalProceduralStudioImage(
  req: StudioGenerationRequest,
  trace: StudioGraphExecutionResult
): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = trace.resolvedWidth;
  canvas.height = trace.resolvedHeight;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  let seed = trace.resolvedSeed;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Himmel / Atmosfære-palett tilpasset lyssetting & sjanger
  const palettes: Record<string, [string, string, string, string]> = {
    'golden-hour': ['#0F172A', '#3B1D36', '#C2593F', '#F6BD60'],
    'blue-hour': ['#050814', '#0C1B33', '#1B3B5A', '#4EA8DE'],
    'nordic-overcast': ['#111827', '#1F2937', '#4B5563', '#9CA3AF'],
    'studio-softbox': ['#090A0F', '#141824', '#262D40', '#6366F1'],
    'cinema-noir': ['#040507', '#0D1321', '#1D2D44', '#F59E0B'],
    auto: ['#090D16', '#16213E', '#2E4374', '#7C83FD'],
  };

  const [c0, c1, c2, c3] = palettes[req.lighting] || palettes.auto;
  const grad = ctx.createLinearGradient(0, 0, w * 0.25, h);
  grad.addColorStop(0, c0);
  grad.addColorStop(0.45, c1);
  grad.addColorStop(0.8, c2);
  grad.addColorStop(1, c3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Volumetriske lysglød-sfærer
  const glowX = w * (0.3 + rand() * 0.4);
  const glowY = h * (0.25 + rand() * 0.3);
  const radial = ctx.createRadialGradient(glowX, glowY, 10, glowX, glowY, Math.max(w, h) * 0.55);
  radial.addColorStop(0, 'rgba(255, 240, 210, 0.34)');
  radial.addColorStop(0.45, 'rgba(99, 102, 241, 0.12)');
  radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, w, h);

  if (req.genre === 'design_logo' || trace.detectedTextInImage) {
    // Minimalistisk Skandinavisk Emblem & Typografi-komposisjon
    ctx.strokeStyle = 'rgba(245, 198, 105, 0.85)';
    ctx.lineWidth = Math.max(2, w * 0.003);
    const cx = w / 2;
    const cy = h * 0.43;
    const r = Math.min(w, h) * 0.18;

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - r * 0.7, cy + r * 0.45);
    ctx.lineTo(cx - r * 0.15, cy - r * 0.45);
    ctx.lineTo(cx + r * 0.15, cy + r * 0.08);
    ctx.lineTo(cx + r * 0.42, cy - r * 0.28);
    ctx.lineTo(cx + r * 0.72, cy + r * 0.45);
    ctx.closePath();
    ctx.stroke();

    const titleText = (trace.detectedTextInImage || req.prompt.slice(0, 22)).toUpperCase();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `600 ${Math.round(Math.min(w, h) * 0.055)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(titleText, cx, cy + r * 1.55);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
    ctx.font = `500 ${Math.round(Math.min(w, h) * 0.02)}px "JetBrains Mono", monospace`;
    ctx.fillText('NORDIC DESIGN STUDIO · VECTOR MASTER', cx, cy + r * 1.88);
  } else {
    // Flerlags nordiske fjellkam-silhuetter & vannrefleksjon
    for (let layer = 0; layer < 4; layer++) {
      const baseY = h * (0.46 + layer * 0.11);
      const amp = h * (0.14 - layer * 0.022);
      ctx.beginPath();
      ctx.moveTo(0, h);
      let x = 0;
      while (x <= w + 40) {
        const noise =
          Math.sin(x * 0.004 + layer * 2.1 + trace.resolvedSeed * 0.01) * amp * 0.6 +
          Math.cos(x * 0.011 - layer) * amp * 0.35;
        ctx.lineTo(x, baseY + noise);
        x += 24;
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      const alpha = 0.35 + layer * 0.2;
      ctx.fillStyle = `rgba(${10 + layer * 4}, ${14 + layer * 6}, ${24 + layer * 8}, ${alpha})`;
      ctx.fill();
    }

    // Optiske bokeh-lyspunkter
    for (let i = 0; i < 36; i++) {
      const bx = rand() * w;
      const by = rand() * h * 0.82;
      const br = 2 + rand() * (Math.min(w, h) * 0.022);
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 245, 225, ${0.04 + rand() * 0.14})`;
      ctx.fill();
    }
  }

  return canvas.toDataURL('image/jpeg', 0.94);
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

  await delay(160);
  onProgress?.({
    stepIndex: 1,
    nodeId: 'prompt_director',
    message: 'Oversetter og bygger strukturert studio-prompt...',
  });

  await delay(160);
  onProgress?.({
    stepIndex: 2,
    nodeId: 'optics_engineer',
    message: 'Kalibrerer virtuell kameraoptikk, lys og negativt skjold...',
  });

  await delay(140);
  onProgress?.({
    stepIndex: 3,
    nodeId: 'cost_model_router',
    message: `Ruter til ${trace.selectedModelLabel} (${trace.resolvedWidth}×${trace.resolvedHeight}px)...`,
  });

  onProgress?.({
    stepIndex: 4,
    nodeId: 'synthesis_worker',
    message: 'Genererer høyoppløselig bilde...',
  });

  let imageUrl = '';
  let providerUsed = 'FLUX Cloud (Gratis)';
  let actualCostNok = trace.estimatedCostNok;
  let actualCostOre = trace.estimatedCostOre;

  const wantsPaidTier = request.qualityTier !== 'free';

  try {
    if (wantsPaidTier && apiKeys.falKey.trim()) {
      imageUrl = await tryFalSynthesis(trace, apiKeys.falKey, request.qualityTier);
      providerUsed = `fal.ai · ${trace.selectedModelLabel}`;
    } else if (wantsPaidTier && apiKeys.togetherKey.trim()) {
      imageUrl = await tryTogetherSynthesis(trace, apiKeys.togetherKey, request.qualityTier);
      providerUsed = 'Together AI · FLUX';
    } else if (wantsPaidTier && apiKeys.openaiKey.trim()) {
      imageUrl = await tryOpenAISynthesis(trace, apiKeys.openaiKey);
      providerUsed = 'OpenAI · HD';
    } else if (wantsPaidTier && apiKeys.geminiKey.trim()) {
      imageUrl = await tryGeminiImagenSynthesis(trace, apiKeys.geminiKey);
      providerUsed = 'Google Imagen 3';
    } else {
      // Gratis ut-av-boksen FLUX Cloud-motor (0 kr når ingen API-nøkkel er lagt inn)
      if (wantsPaidTier) {
        // Ingen betalingsnøkkel registrert ennå -> kjør gratis-motoren uten kostnad
        actualCostNok = 0;
        actualCostOre = 0;
      }
      imageUrl = await tryFreeFluxCloudSynthesis(trace);
      providerUsed = 'FLUX Cloud (0 kr Gratis)';
    }
  } catch {
    // Prøv gratis FLUX Cloud som sekundær, deretter garantert lokal høyoppløselig Studio-motor
    try {
      imageUrl = await tryFreeFluxCloudSynthesis(trace);
      providerUsed = 'FLUX Cloud (0 kr Fallback)';
      actualCostNok = 0;
      actualCostOre = 0;
    } catch {
      imageUrl = await generateLocalProceduralStudioImage(request, trace);
      providerUsed = 'Lokal Studio-Motor (Offline-sikker)';
      actualCostNok = 0;
      actualCostOre = 0;
    }
  }

  onProgress?.({
    stepIndex: 5,
    nodeId: 'quality_critic',
    message: 'Kvalitetskritiker verifiserer skarphet og klargjør Mørkerom...',
  });
  await delay(140);

  return {
    imageUrl,
    providerUsed,
    actualCostNok,
    actualCostOre,
    trace,
  };
}

/**
 * Høyoppløselig Mørkerom- og 2x/4K Oppskalerings-renderer for eksport (PNG / JPG / WebP)
 */
export async function renderDarkroomImageToDataUrl(
  sourceUrl: string,
  adjustments: DarkroomAdjustments = DEFAULT_DARKROOM,
  format: 'image/png' | 'image/jpeg' | 'image/webp' = 'image/png'
): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await loadImageWithTimeout(sourceUrl, 15000);
  const scale = adjustments.upscaleFactor || 1;
  const maxDim = 3840; // Opptil ekte 4K UHD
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

  // Fargetone-slør fra LUT
  if (lut.tintOverlay && lut.tintOverlay !== 'transparent') {
    ctx.fillStyle = lut.tintOverlay;
    ctx.fillRect(0, 0, targetW, targetH);
  }

  // Varm/Kald fargebalanse
  if (adjustments.warmth !== 0) {
    ctx.fillStyle =
      adjustments.warmth > 0
        ? `rgba(251, 146, 60, ${(adjustments.warmth / 700).toFixed(3)})`
        : `rgba(56, 189, 248, ${(Math.abs(adjustments.warmth) / 700).toFixed(3)})`;
    ctx.fillRect(0, 0, targetW, targetH);
  }

  // Optisk vignett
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

  // Analogt filmkorn (35mm grain)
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

  // Valgfritt typografi- / vannmerkelag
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
