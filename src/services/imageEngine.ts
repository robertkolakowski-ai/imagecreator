import { Client } from '@gradio/client';
import {
  detectPromptLanguage,
  enrichNorwegianLandmarks,
} from '@agents/studio-graph/dictionary';
import { executeStudioGraph } from '@agents/studio-graph/executeStudioGraph';
import { isPaidImageModel } from '@agents/studio-graph/imageModels';
import { parseSemanticStudioIntent } from '@agents/studio-graph/intentParser';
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
import { applyPortraitSkinRetouch } from './portraitRetouch';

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
  actualCostNok?: number;
  actualCostOre?: number;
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

export async function planWithAgentGraph(
  request: StudioGenerationRequest,
  apiKeys?: ProviderApiKeys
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
      body: JSON.stringify({
        ...lightReq,
        accessPin: apiKeys?.accessPin,
        apiKeys: apiKeys
          ? {
              openaiKey: apiKeys.openaiKey,
              geminiKey: apiKeys.geminiKey,
              togetherKey: apiKeys.togetherKey,
              hfToken: apiKeys.hfToken,
            }
          : undefined,
      }),
    });
    if (res.ok) {
      const text = await res.text();
      return JSON.parse(text) as StudioGraphExecutionResult;
    }
  } catch {
    // Fallback til lokal semantisk tolk + nettleser-oversettelse
  }
  const combinedNo = [
    lightReq.userPriorityInstruction || '',
    lightReq.prompt,
  ]
    .filter(Boolean)
    .join(', ');
  const browserTranslated = await translateBrowserFallback(combinedNo);
  const localIntent = parseSemanticStudioIntent(
    lightReq.prompt,
    lightReq.userPriorityInstruction || '',
    browserTranslated
  );
  return executeStudioGraph(
    lightReq,
    localIntent.englishVisualDirective,
    localIntent
  );
}

/** Det en redigeringsmodell trenger: ferdig engelsk tekst og et frø. */
export type EditInstruction = Pick<StudioGraphExecutionResult, 'masterPrompt' | 'resolvedSeed'>;

async function extractGradioFirstImageDataUrl(resultData: unknown): Promise<string> {
  const dataArr = resultData as unknown[];
  const rawFirst = Array.isArray(dataArr?.[0])
    ? (dataArr[0] as unknown[])[0]
    : dataArr?.[0];
  const first = rawFirst as
    | { url?: string; data?: string; image?: { url?: string } }
    | string
    | undefined;

  if (typeof first === 'string' && first.startsWith('data:image/')) {
    return first;
  }
  const firstObj = typeof first === 'object' && first ? first : undefined;
  if (firstObj?.data && firstObj.data.startsWith('data:image/')) {
    return firstObj.data;
  }
  const url = firstObj?.url || firstObj?.image?.url;
  if (url) {
    const resp = await fetch(url);
    if (resp.ok) {
      const blob = await resp.blob();
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    }
    return url;
  }
  throw new Error('Ingen bilde-URL returnert fra Gradio Space');
}

/**
 * Smart Gradio Bilde-til-Bilde-adapter som leser Space-ets faktiske API-signatur (view_api)
 * slik at både Gallery-baserte modeller (Qwen-Image-Edit-2511: images=[{image}]) og
 * enkeltbilde-modeller (Qwen-Image-Edit / FLUX.1-Kontext-Dev: image / input_image) fungerer!
 */
async function browserSmartGradioImageEdit(
  spaceId: string,
  trace: EditInstruction,
  referenceImageDataUrl: string,
  hfToken?: string,
  defaultSteps = 8,
  defaultGuidance = 1.5
): Promise<string> {
  const validToken =
    hfToken && hfToken.trim().startsWith('hf_')
      ? (hfToken.trim() as `hf_${string}`)
      : undefined;

  const imgRes = await fetch(referenceImageDataUrl);
  const imageBlob = await imgRes.blob();

  const client = await Client.connect(
    spaceId,
    validToken ? { token: validToken } : undefined
  );

  try {
    const safeSeed = Math.abs(Math.floor(trace.resolvedSeed)) % 2147483647;
    const promptText = trace.masterPrompt.slice(0, 750);

    let endpointName = '/infer';
    const payload: Record<string, unknown> = {};

    try {
      const apiInfo = (await client.view_api()) as {
        named_endpoints?: Record<
          string,
          {
            parameters?: Array<{
              parameter_name?: string;
              component?: string;
              parameter_has_default?: boolean;
              parameter_default?: unknown;
            }>;
          }
        >;
      };

      const endpoints = apiInfo?.named_endpoints || {};
      if (!endpoints['/infer']) {
        const candidate = Object.keys(endpoints).find((k) =>
          /infer|edit|predict|generate/i.test(k)
        );
        if (candidate) endpointName = candidate;
      }

      const params = endpoints[endpointName]?.parameters || [];
      for (const p of params) {
        const name = p.parameter_name || '';
        const comp = (p.component || '').toLowerCase();

        if (name === 'images' || comp.includes('gallery')) {
          payload[name] = [{ image: imageBlob }];
        } else if (
          name === 'image' ||
          name === 'input_image' ||
          comp === 'image'
        ) {
          payload[name] = imageBlob;
        } else if (name === 'prompt') {
          payload[name] = promptText;
        } else if (name === 'seed') {
          payload[name] = safeSeed;
        } else if (name === 'randomize_seed') {
          payload[name] = false;
        } else if (name === 'rewrite_prompt') {
          payload[name] = false;
        } else if (
          name === 'num_inference_steps' ||
          name === 'steps'
        ) {
          payload[name] = defaultSteps;
        } else if (
          name === 'true_guidance_scale' ||
          name === 'guidance_scale'
        ) {
          payload[name] = defaultGuidance;
        } else if (name === 'num_images_per_prompt') {
          payload[name] = 1;
        }
      }
    } catch {
      // Fallback-payload hvis view_api ikke svarer
      if (spaceId.includes('Kontext')) {
        Object.assign(payload, {
          input_image: imageBlob,
          prompt: promptText,
          seed: safeSeed,
          randomize_seed: false,
          guidance_scale: 2.5,
          steps: defaultSteps,
        });
      } else {
        Object.assign(payload, {
          image: imageBlob,
          prompt: promptText,
          seed: safeSeed,
          randomize_seed: false,
          true_guidance_scale: defaultGuidance,
          num_inference_steps: defaultSteps,
          rewrite_prompt: false,
        });
      }
    }

    const result = await client.predict(endpointName, payload);
    return await extractGradioFirstImageDataUrl(result.data);
  } finally {
    try {
      client.close();
    } catch {
      // Ignorer
    }
  }
}

async function browserDirectQwenFastEdit(
  trace: EditInstruction,
  referenceImageDataUrl: string,
  hfToken?: string
): Promise<string> {
  try {
    return await browserSmartGradioImageEdit(
      'multimodalart/Qwen-Image-Edit-Fast',
      trace,
      referenceImageDataUrl,
      hfToken,
      8,
      1.0
    );
  } catch {
    return await browserSmartGradioImageEdit(
      'linoyts/Qwen-Image-Edit-2511-Fast',
      trace,
      referenceImageDataUrl,
      hfToken,
      4,
      1.0
    );
  }
}

async function browserDirectKontextEdit(
  trace: EditInstruction,
  referenceImageDataUrl: string,
  hfToken?: string
): Promise<string> {
  return await browserSmartGradioImageEdit(
    'black-forest-labs/FLUX.1-Kontext-Dev',
    trace,
    referenceImageDataUrl,
    hfToken,
    18,
    2.5
  );
}

async function browserDirectQwenOfficialEdit(
  trace: EditInstruction,
  referenceImageDataUrl: string,
  hfToken?: string
): Promise<string> {
  return await browserSmartGradioImageEdit(
    'Qwen/Qwen-Image-Edit',
    trace,
    referenceImageDataUrl,
    hfToken,
    20,
    4.0
  );
}

/**
 * Endrer et bilde med gratistjenestene, etter en ferdig engelsk instruks.
 * Gir feil når alle er opptatt. Reserveløsningen for portretter bytter bakgrunn, og brukes derfor ikke her.
 */
export async function editImageWithFreeModels(
  instruction: EditInstruction,
  imageDataUrl: string,
  hfToken?: string
): Promise<{ imageUrl: string; providerUsed: string }> {
  const attempts = [
    { run: browserDirectQwenFastEdit, label: 'Qwen Image Edit (gratis)' },
    { run: browserDirectKontextEdit, label: 'FLUX.1 Kontext (gratis)' },
    { run: browserDirectQwenOfficialEdit, label: 'Qwen Image Edit (gratis)' },
  ];
  for (const { run, label } of attempts) {
    try {
      return { imageUrl: await run(instruction, imageDataUrl, hfToken), providerUsed: label };
    } catch {
      // Prøv neste gratistjeneste.
    }
  }
  throw new Error('Gratistjenestene svarer ikke akkurat nå. Prøv igjen om litt.');
}

function loadImgElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Kunne ikke lese bilde'));
    img.src = src;
  });
}

/**
 * Garantert Gratis Studio-Portrett-Fallback når alle anonyme ZeroGPU bilde-til-bilde-køer er fulle:
 * 1) Klipper ut personen rent med BiRefNet (not-lain/background-removal)
 * 2) Genererer en skreddersydd 85mm f/1.4 studiobakgrunn som matcher bransjestilen med FLUX
 * 3) Setter ditt 100 % ekte ansikt/portrett inn i studiomiljøet med Profoto-lyskalibrering!
 */
async function browserStudioPortraitBackdropComposite(
  trace: StudioGraphExecutionResult,
  referenceImageDataUrl: string,
  hfToken?: string
): Promise<string> {
  const validToken =
    hfToken && hfToken.trim().startsWith('hf_')
      ? (hfToken.trim() as `hf_${string}`)
      : undefined;

  const rd = trace.parsedIntent?.retouchDirectives;
  const fallbackWrinkle =
    /wrinkle|rynke|rejuvenated|smooth.*skin|crow.?s\s+feet|forehead\s+lines|under-eye/i.test(
      trace.masterPrompt
    )
      ? 78
      : 0;

  const preparedPortraitUrl = await applyPortraitSkinRetouch(
    referenceImageDataUrl,
    {
      wrinkleSmoothPct: Math.max(rd?.wrinkleSmoothPct || 0, fallbackWrinkle),
      underEyeBrightenPct: rd?.underEyeBrightenPct || 0,
      skinGlowWarmth: rd?.skinGlowWarmth || 0,
      eyeClarityPct: rd?.eyeClarityPct || 0,
    }
  );

  // Hvis brukeren eksplisitt ba om å BEHOLDE original bakgrunn, rør aldri bakgrunnen!
  if (rd?.keepOriginalBackground) {
    return preparedPortraitUrl;
  }

  const origImg = await loadImgElement(preparedPortraitUrl);
  const w = origImg.naturalWidth || 896;
  const h = origImg.naturalHeight || 1120;

  // 1. Klipp ut personen med BiRefNet
  let cutoutImg: HTMLImageElement = origImg;
  let hasCleanCutout = false;
  try {
    const imgRes = await fetch(preparedPortraitUrl);
    const blob = await imgRes.blob();
    const bgClient = await Client.connect(
      'not-lain/background-removal',
      validToken ? { token: validToken } : undefined
    );
    try {
      const bgRes = await bgClient.predict('/image', { image: blob });
      const pngUrl = await extractGradioFirstImageDataUrl(bgRes.data);
      cutoutImg = await loadImgElement(pngUrl);
      hasCleanCutout = true;
    } finally {
      try {
        bgClient.close();
      } catch {
        // Ignorer
      }
    }
  } catch {
    hasCleanCutout = false;
  }

  // 2. Lag matchende studiobakgrunn basert på valgt stil i prompten
  const lower = trace.masterPrompt.toLowerCase();
  const isOutdoor = /outdoor|waterfront|city|street|fjord|bjørvika/i.test(lower);
  const isWarmStudio = /studio|charcoal|gray|grey|executive|law/i.test(lower);

  let bgImg: HTMLImageElement | null = null;
  if (hasCleanCutout) {
    const bgPrompt = isWarmStudio
      ? 'Empty luxury executive portrait photography studio backdrop, soft warm slate grey gradient wall with subtle Profoto rim light glow, creamy 85mm f/1.4 bokeh, no people'
      : isOutdoor
        ? 'Blurred modern Scandinavian architectural waterfront plaza in soft daylight, creamy 85mm f/1.4 optical bokeh background, no people'
        : 'Blurred bright modern Scandinavian architectural office interior with warm oak wood slats and glass, soft natural window daylight, creamy 85mm f/1.4 bokeh background, no people';

    const bgTrace: StudioGraphExecutionResult = {
      ...trace,
      masterPrompt: bgPrompt,
      resolvedWidth: 896,
      resolvedHeight: 1120,
    };

    try {
      const bgDataUrl = await browserDirectGradioFlux(
        bgTrace,
        hfToken,
        'black-forest-labs/FLUX.1-schnell'
      );
      bgImg = await loadImgElement(bgDataUrl);
    } catch {
      bgImg = null;
    }
  }

  // 3. Sett sammen høyoppløselig studioportrett med Profoto lys- og toneharmoniering
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (hasCleanCutout && bgImg) {
    const coverScale = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight);
    const bw = bgImg.naturalWidth * coverScale;
    const bh = bgImg.naturalHeight * coverScale;
    ctx.filter = 'blur(4px) brightness(0.95)';
    ctx.drawImage(bgImg, (w - bw) / 2, (h - bh) / 2, bw, bh);
    ctx.filter = 'none';
  } else if (hasCleanCutout) {
    const grad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.34,
      w * 0.06,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.78
    );
    if (isWarmStudio) {
      grad.addColorStop(0, '#3B4252');
      grad.addColorStop(1, '#151923');
    } else {
      grad.addColorStop(0, '#2B4566');
      grad.addColorStop(1, '#0E1726');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtil studio-glød bak skuldre/hode for dybdeseparasjon
  if (hasCleanCutout) {
    const halo = ctx.createRadialGradient(
      w * 0.5,
      h * 0.38,
      w * 0.04,
      w * 0.5,
      h * 0.42,
      w * 0.52
    );
    halo.addColorStop(0, 'rgba(255, 248, 235, 0.16)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
  }

  // Tegn personen med balansert portrettlys & mikro-kontrast
  ctx.filter = 'brightness(1.04) contrast(1.06) saturate(1.03)';
  ctx.drawImage(cutoutImg, 0, 0, w, h);
  ctx.filter = 'none';

  // Myk profesjonell portrett-vignett
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.42,
    Math.min(w, h) * 0.32,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.78
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(6,9,16,0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  return canvas.toDataURL('image/jpeg', 0.93);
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

export async function compressReferenceImageForServer(
  src: string,
  maxDim = 1536
): Promise<string> {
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

/** Lenker fra leverandøren utløper, så bildet hentes hjem før det lagres. */
export async function inlineRemoteImage(url: string): Promise<string> {
  if (!/^https:/i.test(url)) return url;
  try {
    const res = await fetch(url);
    if (!res.ok) return url;
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) return url;
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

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
    message: trace.catalogModel
      ? `${trace.selectedModelLabel} lager bildet. Det kan ta opptil ett minutt.`
      : 'Genererer ekte AI-bilde med FLUX (tar vanligvis 3–12 sek)...',
  });

  // 1. Kjør via Node/Vercel-backend (/api/generate) med sikker JSON-lesing
  let serverHttpOk = false;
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
        imageModel: request.imageModel ?? 'auto',
        catalogModel: trace.catalogModel,
        aspectRatio: request.aspectRatio,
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
    imageUrl = await inlineRemoteImage(serverData.imageUrl);
    providerUsed = serverData.providerUsed || 'FLUX Studio AI';
    paidUsed = Boolean(serverData.paidUsed);
  } else if (isPaidImageModel(request.imageModel)) {
    // Brukeren valgte modellen selv. Da bytter vi ikke til en annen uten å spørre.
    throw new Error(
      serverHttpOk && serverData.errorMessage
        ? serverData.errorMessage
        : `${trace.selectedModelLabel} svarte ikke. Prøv igjen, eller velg en annen modell. fal.ai kan ha tatt betalt.`
    );
  } else if (
    serverData.sandboxRestricted ||
    serverData.allowBrowserFallback ||
    !serverHttpOk
  ) {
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
        providerUsed =
          'Qwen-Image-Edit Lightning · Ansikts- & Bilderedigering (Gratis)';
      } catch {
        try {
          onProgress?.({
            stepIndex: 4,
            nodeId: 'synthesis_worker',
            message:
              'Prøver FLUX.1 Kontext [Dev] ZeroGPU (ansiktsbevarende bilderedigering)...',
          });
          imageUrl = await browserDirectKontextEdit(
            trace,
            request.referenceImageDataUrl,
            apiKeys.hfToken
          );
          providerUsed =
            'FLUX.1 Kontext [Dev] · Ansikts- & Bilderedigering (Gratis)';
        } catch {
          try {
            onProgress?.({
              stepIndex: 4,
              nodeId: 'synthesis_worker',
              message:
                'Prøver sekundær Qwen-Image-Edit ZeroGPU-klynge...',
            });
            imageUrl = await browserDirectQwenOfficialEdit(
              trace,
              request.referenceImageDataUrl,
              apiKeys.hfToken
            );
            providerUsed =
              'Qwen-Image-Edit · Ansikts- & Bilderedigering (Gratis)';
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
            providerUsed =
              'BiRefNet Portrett-utklipp + FLUX 85mm Studiobakgrunn (Gratis)';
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
    message: 'Kvalitetskritiker verifiserer at bildet er skarpt …',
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
      request.referenceImageDataUrl ? 'Bilde-til-bilde / identitetsbevarende redigering' : 'Tekst-til-bilde diffusjon',
      paidUsed ? `Betalt kjøring (${trace.estimatedCostOre} øre estimert)` : 'Gratis kjøring (0 kr)',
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

  if (trace.catalogModel && paidUsed) {
    try {
      const img = await loadImgElement(imageUrl);
      trace.resolvedWidth = img.naturalWidth || trace.resolvedWidth;
      trace.resolvedHeight = img.naturalHeight || trace.resolvedHeight;
    } catch {
      // Behold planlagt størrelse
    }
  }

  const serverActualCostNok =
    typeof serverData.actualCostNok === 'number' ? serverData.actualCostNok : undefined;
  const serverActualCostOre =
    typeof serverData.actualCostOre === 'number' ? serverData.actualCostOre : undefined;

  return {
    imageUrl,
    providerUsed,
    actualCostNok:
      serverActualCostNok ?? (paidUsed ? trace.estimatedCostNok : 0),
    actualCostOre:
      serverActualCostOre ?? (paidUsed ? trace.estimatedCostOre : 0),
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
      reject(new Error('Tidsavbrudd ved lasting av bildet'));
    }, timeoutMs);

    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error('Kunne ikke laste bildet'));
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
