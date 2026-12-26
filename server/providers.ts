import { QUALITY_TIERS } from '../agents/studio-graph/catalog';
import {
  buildFalModelCall,
  getImageModelBlock,
  getImageModelCostOre,
  getImageModelVariant,
  IMAGE_MODELS,
  isPaidImageModel,
  PaidImageModelId,
  usdToOre,
} from '../agents/studio-graph/imageModels';
import { AspectRatioId, ImageModelId, QualityTierId } from '../agents/types';
import { isRequestPinAuthorized } from './auth';

export interface ServerGenerateInput {
  masterPrompt: string;
  negativePrompt: string;
  width: number;
  height: number;
  seed: number;
  qualityTier: QualityTierId;
  selectedModelId?: string;
  /** Brukerens eget valg. Da kjøres bare denne modellen, uten reserve. */
  imageModel?: ImageModelId;
  /** Modell og variant fra planen, også når appen valgte modellen selv. */
  catalogModel?: { id: ImageModelId; variantId: string };
  aspectRatio?: AspectRatioId;
  referenceImageDataUrl?: string | null;
  activeProvider?: string;
  accessPin?: string;
  apiKeys?: {
    falKey?: string;
    hfToken?: string;
    togetherKey?: string;
    openaiKey?: string;
    geminiKey?: string;
  };
}

export interface ProviderAttempt {
  provider: string;
  ok: boolean;
  ms: number;
  error?: string;
}

export interface ServerGenerateOutput {
  ok: boolean;
  sandboxRestricted?: boolean;
  allowBrowserFallback?: boolean;
  imageUrl?: string;
  providerUsed?: string;
  paidUsed?: boolean;
  actualCostNok?: number;
  actualCostOre?: number;
  attempts: ProviderAttempt[];
  errorMessage?: string;
}

function detectImageMimeFromBuffer(buf: Buffer, headerContentType?: string | null): string | null {
  if (buf.byteLength < 1024) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'image/png';
  }
  // WEBP: "RIFF"...."WEBP"
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'image/webp';
  }

  // Avvis HTML/JSON-feilsider selv om status var 200
  const headStr = buf.subarray(0, 32).toString('utf8').trimStart();
  if (headStr.startsWith('<') || headStr.startsWith('{') || headStr.startsWith('[')) {
    return null;
  }

  if (headerContentType && headerContentType.toLowerCase().startsWith('image/')) {
    return headerContentType.split(';')[0].trim();
  }

  return null;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 30000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ImageCreatorStudio/1.2',
        ...(init.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchImageAsDataUrl(
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = 32000
): Promise<string> {
  const res = await fetchWithTimeout(
    url,
    {
      method: 'GET',
      headers: {
        Accept: 'image/webp,image/png,image/jpeg,image/*;q=0.9,*/*;q=0.5',
        ...headers,
      },
    },
    timeoutMs
  );

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fra bilde-URL`);
  }

  const arr = await res.arrayBuffer();
  const buf = Buffer.from(arr);
  const mime = detectImageMimeFromBuffer(buf, res.headers.get('content-type'));
  if (!mime) {
    throw new Error('Mottok ikke gyldige bildedata (HTML/tekst avvist)');
  }

  return `data:${mime};base64,${buf.toString('base64')}`;
}

function clampDim32(v: number): number {
  const clamped = Math.max(512, Math.min(1536, v));
  return Math.round(clamped / 32) * 32;
}

/**
 * GRATIS MOTOR 1: Offisiell Black Forest Labs FLUX.1-schnell på Hugging Face ZeroGPU
 */
async function generateViaGradioFluxSpace(
  spaceId: string,
  input: ServerGenerateInput,
  hfToken?: string,
  maxWaitMs = 34000
): Promise<string> {
  const { Client } = await import('@gradio/client');

  const validToken =
    hfToken && hfToken.trim().startsWith('hf_')
      ? (hfToken.trim() as `hf_${string}`)
      : undefined;

  const connectTimeout = Math.min(12000, Math.max(5000, Math.floor(maxWaitMs * 0.4)));
  const client = await Promise.race([
    Client.connect(spaceId, validToken ? { token: validToken } : undefined),
    new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error(`Tidsavbrudd ved tilkobling til ${spaceId}`)),
        connectTimeout
      )
    ),
  ]);

  try {
    const safeSeed = Math.abs(Math.floor(input.seed)) % 2147483647;
    const width = clampDim32(input.width);
    const height = clampDim32(input.height);

    const payload =
      spaceId === 'multimodalart/FLUX.1-merged'
        ? {
            prompt: input.masterPrompt.slice(0, 900),
            seed: safeSeed,
            randomize_seed: false,
            width,
            height,
            guidance_scale: 3.5,
            num_inference_steps: 8,
          }
        : {
            prompt: input.masterPrompt.slice(0, 900),
            seed: safeSeed,
            randomize_seed: false,
            width,
            height,
            num_inference_steps: 4,
          };

    const predictTimeout = Math.max(8000, maxWaitMs - connectTimeout);
    const result = await Promise.race([
      client.predict('/infer', payload),
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error(`Tidsavbrudd under GPU-generering på ${spaceId}`)),
          predictTimeout
        )
      ),
    ]);

    const dataArr = result.data as unknown[];
    const first = dataArr?.[0];
    if (!first) {
      throw new Error('Tomt svar fra Gradio FLUX Space');
    }

    if (typeof first === 'string' && first.startsWith('data:image/')) {
      return first;
    }

    const fileObj = first as { url?: string; path?: string; data?: string };
    if (fileObj.data && fileObj.data.startsWith('data:image/')) {
      return fileObj.data;
    }

    let fileUrl = fileObj.url || '';
    if (!fileUrl && fileObj.path && client.config?.root) {
      const root = client.config.root.replace(/\/$/, '');
      fileUrl = `${root}/gradio_api/file=${fileObj.path}`;
    }

    if (!fileUrl) {
      throw new Error('Fant ingen bilde-URL i svaret fra Gradio Space');
    }

    const authHeaders: Record<string, string> = validToken
      ? { Authorization: `Bearer ${validToken}` }
      : {};
    return await fetchImageAsDataUrl(fileUrl, authHeaders, 20000);
  } finally {
    try {
      client.close();
    } catch {
      // Ignorer lukkefeil
    }
  }
}

/**
 * GRATIS / TOKEN MOTOR: Hugging Face Serverless Inference Router (hvis hf_ token er oppgitt)
 */
async function generateViaHuggingFaceRouter(
  input: ServerGenerateInput,
  hfToken: string
): Promise<string> {
  const res = await fetchWithTimeout(
    'https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${hfToken.trim()}`,
        'Content-Type': 'application/json',
        Accept: 'image/jpeg,image/png,image/webp',
      },
      body: JSON.stringify({
        inputs: input.masterPrompt.slice(0, 900),
        parameters: {
          width: clampDim32(input.width),
          height: clampDim32(input.height),
          num_inference_steps: 4,
          seed: input.seed,
        },
      }),
    },
    30000
  );

  if (!res.ok) {
    throw new Error(`HF Router svarte HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const mime = detectImageMimeFromBuffer(buf, res.headers.get('content-type'));
  if (!mime) {
    throw new Error('HF Router returnerte ikke bilde');
  }
  return `data:${mime};base64,${buf.toString('base64')}`;
}

/**
 * GRATIS MOTOR 2: Pollinations 2026 Unified + Legacy Flux Endpoints (uten nologo-restriksjon)
 */
async function generateViaPollinationsServer(
  input: ServerGenerateInput
): Promise<string> {
  const shortPrompt = input.masterPrompt.slice(0, 340).trim();
  const w = clampDim32(input.width);
  const h = clampDim32(input.height);

  // 2A: Ny OpenAI-kompatibel POST på gen.pollinations.ai
  try {
    const postRes = await fetchWithTimeout(
      'https://gen.pollinations.ai/v1/images/generations',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'flux',
          prompt: shortPrompt,
          size: `${w}x${h}`,
          seed: input.seed,
          response_format: 'b64_json',
        }),
      },
      26000
    );

    if (postRes.ok) {
      const json = (await postRes.json()) as {
        data?: Array<{ b64_json?: string; url?: string }>;
      };
      const b64 = json?.data?.[0]?.b64_json;
      if (b64 && b64.length > 500) {
        return `data:image/jpeg;base64,${b64}`;
      }
      const u = json?.data?.[0]?.url;
      if (u) {
        return await fetchImageAsDataUrl(u, {}, 20000);
      }
    }
  } catch {
    // Gå videre til GET-endepunktene
  }

  // 2B: GET gen.pollinations.ai/image/{prompt}
  try {
    const unifiedUrl = `https://gen.pollinations.ai/image/${encodeURIComponent(
      shortPrompt
    )}?model=flux&width=${w}&height=${h}&seed=${input.seed}`;
    return await fetchImageAsDataUrl(unifiedUrl, {}, 28000);
  } catch {
    // Gå videre til legacy endepunkt
  }

  // 2C: Legacy image.pollinations.ai/prompt/{prompt} (UTEN nologo=true som krever konto)
  const legacyUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    shortPrompt
  )}?model=flux&width=${w}&height=${h}&seed=${input.seed}`;
  return await fetchImageAsDataUrl(legacyUrl, {}, 32000);
}

/**
 * GRATIS MOTOR 3: AI Horde (100 % nøkkelfritt åpent GPU-fellesskap med apikey 0000000000)
 * Velger automatisk beste aktive FLUX.1-Schnell eller SDXL fotomodell (aldri gammel SD 1.5!).
 */
async function pickBestOnlineHordeModel(): Promise<{
  modelName: string;
  isFlux: boolean;
}> {
  try {
    const res = await fetchWithTimeout(
      'https://aihorde.net/api/v2/status/models?type=image&min_count=1',
      { method: 'GET' },
      5000
    );
    if (res.ok) {
      const models = (await res.json()) as Array<{
        name: string;
        count: number;
        queued: number;
      }>;
      const byName = new Map(models.map((m) => [m.name, m]));

      // 1. Foretrekk ekte FLUX.1-Schnell (kun 4 steg -> lynraskt og svært lav kudos-kost!)
      for (const fluxCandidate of [
        'Flux.1-Schnell fp8 (Compact)',
        'Flux.1-Schnell',
      ]) {
        const hit = byName.get(fluxCandidate);
        if (hit && hit.count >= 1) {
          return { modelName: hit.name, isFlux: true };
        }
      }

      // 2. Ellers velg beste aktive SDXL-modell med ledige arbeidere
      for (const xlCandidate of [
        'AlbedoBase XL (SDXL)',
        'Juggernaut XL',
        'Dreamshaper XL',
        'ICBINP XL',
        'Animagine XL',
      ]) {
        const hit = byName.get(xlCandidate);
        if (hit && hit.count >= 1) {
          return { modelName: hit.name, isFlux: false };
        }
      }
    }
  } catch {
    // Fallback til kjent Flux.1-Schnell modellnavn
  }
  return { modelName: 'Flux.1-Schnell fp8 (Compact)', isFlux: true };
}

async function generateViaAiHorde(
  input: ServerGenerateInput,
  maxWaitMs = 52000
): Promise<string> {
  const chosen = await pickBestOnlineHordeModel();

  // Flux.1-Schnell bruker kun 4 steg -> tillater høyere oppløsning (opptil 896px) gratis!
  const maxSide = chosen.isFlux ? 896 : 640;
  const scale = maxSide / Math.max(input.width, input.height);
  const hordeW = Math.max(384, Math.round((input.width * scale) / 64) * 64);
  const hordeH = Math.max(384, Math.round((input.height * scale) / 64) * 64);

  const combinedPrompt = chosen.isFlux
    ? input.masterPrompt.slice(0, 650)
    : `${input.masterPrompt.slice(0, 550)} ### ${input.negativePrompt.slice(0, 240)}`;

  const headers = {
    apikey: process.env.HORDE_API_KEY?.trim() || '0000000000',
    'Client-Agent': 'ImageCreatorStudio:1.3:github.com/robertkolakowski-ai/imagecreator',
    'Content-Type': 'application/json',
  };

  const submitRes = await fetchWithTimeout(
    'https://aihorde.net/api/v2/generate/async',
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        prompt: combinedPrompt,
        models: [chosen.modelName],
        params: {
          width: hordeW,
          height: hordeH,
          steps: chosen.isFlux ? 4 : 20,
          cfg_scale: chosen.isFlux ? 1 : 6.5,
          sampler_name: chosen.isFlux ? 'k_euler' : 'k_dpmpp_2m',
          seed: String(input.seed),
          n: 1,
        },
        nsfw: false,
        censor_nsfw: true,
        r2: true,
      }),
    },
    15000
  );

  if (!submitRes.ok) {
    const txt = await submitRes.text();
    throw new Error(`AI Horde (${chosen.modelName}) HTTP ${submitRes.status}: ${txt.slice(0, 90)}`);
  }

  const submitJson = (await submitRes.json()) as { id?: string };
  const jobId = submitJson.id;
  if (!jobId) {
    throw new Error('AI Horde returnerte ingen jobb-ID');
  }

  const deadline = Date.now() + Math.max(12000, maxWaitMs);
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 2400));
    const checkRes = await fetchWithTimeout(
      `https://aihorde.net/api/v2/generate/check/${jobId}`,
      { headers },
      10000
    );
    if (!checkRes.ok) continue;
    const checkData = (await checkRes.json()) as {
      done?: boolean;
      faulted?: boolean;
      is_possible?: boolean;
    };
    if (checkData.faulted || checkData.is_possible === false) {
      throw new Error('AI Horde kunne ikke fullføre genereringen');
    }
    if (checkData.done) {
      const statusRes = await fetchWithTimeout(
        `https://aihorde.net/api/v2/generate/status/${jobId}`,
        { headers },
        15000
      );
      if (!statusRes.ok) {
        throw new Error(`AI Horde status HTTP ${statusRes.status}`);
      }
      const statusData = (await statusRes.json()) as {
        generations?: Array<{ img?: string }>;
      };
      const imgField = statusData.generations?.[0]?.img;
      if (!imgField) {
        throw new Error('AI Horde returnerte tomt bilde');
      }
      if (imgField.startsWith('http')) {
        return await fetchImageAsDataUrl(imgField, {}, 20000);
      }
      return `data:image/webp;base64,${imgField}`;
    }
  }

  throw new Error('AI Horde tidsavbrudd (kø for lang)');
}

function dataUrlToImageBlob(dataUrl: string): Blob {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    throw new Error('Ugyldig bilde-dataURL');
  }
  const header = dataUrl.slice(0, commaIdx);
  const b64 = dataUrl.slice(commaIdx + 1);
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const buf = Buffer.from(b64, 'base64');
  return new Blob([buf], { type: mime });
}

async function generateViaGradioQwenFastEdit(
  input: ServerGenerateInput,
  hfToken?: string,
  maxWaitMs = 24000
): Promise<string> {
  if (!input.referenceImageDataUrl) {
    throw new Error('Mangler opplastet bilde');
  }
  const { Client } = await import('@gradio/client');
  const validToken =
    hfToken && hfToken.trim().startsWith('hf_')
      ? (hfToken.trim() as `hf_${string}`)
      : undefined;

  const connectTimeout = Math.min(9000, Math.max(4000, Math.floor(maxWaitMs * 0.35)));
  const client = await Promise.race([
    Client.connect(
      'multimodalart/Qwen-Image-Edit-Fast',
      validToken ? { token: validToken } : undefined
    ),
    new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error('Tidsavbrudd ved tilkobling til Qwen-Image-Edit-Fast')),
        connectTimeout
      )
    ),
  ]);

  try {
    const safeSeed = Math.abs(Math.floor(input.seed)) % 2147483647;
    const imageBlob = dataUrlToImageBlob(input.referenceImageDataUrl);
    const predictTimeout = Math.max(9000, maxWaitMs - connectTimeout);
    const promptText = input.masterPrompt.slice(0, 750);

    let endpointName = '/infer';
    const payload: Record<string, unknown> = {
      image: imageBlob,
      prompt: promptText,
      seed: safeSeed,
      randomize_seed: false,
      true_guidance_scale: 1.0,
      num_inference_steps: 8,
      rewrite_prompt: false,
    };

    try {
      const apiInfo = (await client.view_api()) as {
        named_endpoints?: Record<
          string,
          { parameters?: Array<{ parameter_name?: string; component?: string }> }
        >;
      };
      const endpoints = apiInfo?.named_endpoints || {};
      if (!endpoints['/infer']) {
        const found = Object.keys(endpoints).find((k) =>
          /infer|edit|predict|generate/i.test(k)
        );
        if (found) endpointName = found;
      }
      const params = endpoints[endpointName]?.parameters || [];
      if (params.length > 0) {
        for (const k of Object.keys(payload)) delete payload[k];
        for (const p of params) {
          const name = p.parameter_name || '';
          const comp = (p.component || '').toLowerCase();
          if (name === 'images' || comp.includes('gallery')) {
            payload[name] = [{ image: imageBlob }];
          } else if (name === 'image' || name === 'input_image' || comp === 'image') {
            payload[name] = imageBlob;
          } else if (name === 'prompt') {
            payload[name] = promptText;
          } else if (name === 'seed') {
            payload[name] = safeSeed;
          } else if (name === 'randomize_seed') {
            payload[name] = false;
          } else if (name === 'rewrite_prompt') {
            payload[name] = false;
          } else if (name === 'num_inference_steps' || name === 'steps') {
            payload[name] = 8;
          } else if (name === 'true_guidance_scale' || name === 'guidance_scale') {
            payload[name] = 1.0;
          } else if (name === 'num_images_per_prompt') {
            payload[name] = 1;
          }
        }
      }
    } catch {
      // Behold standard payload
    }

    const result = await Promise.race([
      client.predict(endpointName, payload),
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error('Tidsavbrudd under Qwen-Image-Edit-Fast')),
          predictTimeout
        )
      ),
    ]);

    const dataArr = result.data as unknown[];
    const first = Array.isArray(dataArr?.[0])
      ? (dataArr[0] as unknown[])[0]
      : dataArr?.[0];
    if (!first) throw new Error('Tomt svar fra Qwen-Image-Edit-Fast');
    if (typeof first === 'string' && first.startsWith('data:image/')) {
      return first;
    }
    const fileObj = first as { url?: string; path?: string; data?: string };
    if (fileObj.data && fileObj.data.startsWith('data:image/')) {
      return fileObj.data;
    }
    let fileUrl = fileObj.url || '';
    if (!fileUrl && fileObj.path && client.config?.root) {
      const root = client.config.root.replace(/\/$/, '');
      fileUrl = `${root}/gradio_api/file=${fileObj.path}`;
    }
    if (!fileUrl) throw new Error('Fant ingen bilde-URL fra Qwen-Image-Edit-Fast');
    const authHeaders: Record<string, string> = validToken
      ? { Authorization: `Bearer ${validToken}` }
      : {};
    return await fetchImageAsDataUrl(fileUrl, authHeaders, 18000);
  } finally {
    try {
      client.close();
    } catch {
      // Ignorer
    }
  }
}

/**
 * GRATIS BILDE-REDIGERING / LINKEDIN-TILPASNING: FLUX.1 Kontext [Dev] på Hugging Face ZeroGPU
 * Endrer klær, lys og bakgrunn på opplastet bilde mens personens ansikt beholdes!
 */
async function generateViaGradioKontextEdit(
  input: ServerGenerateInput,
  hfToken?: string,
  maxWaitMs = 36000
): Promise<string> {
  if (!input.referenceImageDataUrl) {
    throw new Error('Mangler opplastet bilde for FLUX Kontext');
  }

  const startedAt = Date.now();
  const { Client } = await import('@gradio/client');
  const validToken =
    hfToken && hfToken.trim().startsWith('hf_')
      ? (hfToken.trim() as `hf_${string}`)
      : undefined;

  const connectTimeout = Math.min(12000, Math.max(5000, Math.floor(maxWaitMs * 0.35)));
  const client = await Promise.race([
    Client.connect(
      'black-forest-labs/FLUX.1-Kontext-Dev',
      validToken ? { token: validToken } : undefined
    ),
    new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error('Tidsavbrudd ved tilkobling til FLUX.1-Kontext-Dev')),
        connectTimeout
      )
    ),
  ]);

  try {
    const safeSeed = Math.abs(Math.floor(input.seed)) % 2147483647;
    const imageBlob = dataUrlToImageBlob(input.referenceImageDataUrl);
    const predictTimeout = Math.max(12000, maxWaitMs - (Date.now() - startedAt));

    const result = await Promise.race([
      client.predict('/infer', {
        input_image: imageBlob,
        prompt: input.masterPrompt.slice(0, 750),
        seed: safeSeed,
        randomize_seed: false,
        guidance_scale: 2.5,
        steps: 24,
      }),
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error('Tidsavbrudd under FLUX Kontext bilderedigering')),
          predictTimeout
        )
      ),
    ]);

    const dataArr = result.data as unknown[];
    const first = dataArr?.[0];
    if (!first) {
      throw new Error('Tomt svar fra FLUX.1-Kontext-Dev');
    }
    if (typeof first === 'string' && first.startsWith('data:image/')) {
      return first;
    }
    const fileObj = first as { url?: string; path?: string; data?: string };
    if (fileObj.data && fileObj.data.startsWith('data:image/')) {
      return fileObj.data;
    }
    let fileUrl = fileObj.url || '';
    if (!fileUrl && fileObj.path && client.config?.root) {
      const root = client.config.root.replace(/\/$/, '');
      fileUrl = `${root}/gradio_api/file=${fileObj.path}`;
    }
    if (!fileUrl) {
      throw new Error('Fant ingen bilde-URL fra FLUX Kontext');
    }
    const authHeaders: Record<string, string> = validToken
      ? { Authorization: `Bearer ${validToken}` }
      : {};
    return await fetchImageAsDataUrl(fileUrl, authHeaders, 20000);
  } finally {
    try {
      client.close();
    } catch {
      // Ignorer
    }
  }
}

/**
 * BETALTE / PERSONLIGE API-MOTORER (Kjøres trygt fra Node-backend uten CORS-problemer)
 */
async function generateViaFalServer(
  input: ServerGenerateInput,
  falKey: string
): Promise<string> {
  // 1. Hvis bilde er lastet opp (f.eks. LinkedIn-portrett eller bilderedigering) -> bruk FLUX.1 Kontext Pro!
  if (input.referenceImageDataUrl) {
    const kontextRes = await fetchWithTimeout(
      'https://fal.run/fal-ai/flux-pro/kontext',
      {
        method: 'POST',
        headers: {
          Authorization: `Key ${falKey.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: input.masterPrompt,
          image_url: input.referenceImageDataUrl,
          seed: input.seed,
          guidance_scale: 3.2,
          safety_tolerance: '4',
        }),
      },
      44000
    );
    if (kontextRes.ok) {
      const kData = (await kontextRes.json()) as {
        images?: Array<{ url?: string }>;
        image?: { url?: string };
      };
      const kUrl = kData?.images?.[0]?.url || kData?.image?.url;
      if (kUrl) return await fetchImageAsDataUrl(kUrl, {}, 25000);
    } else {
      const errTxt = await kontextRes.text();
      throw new Error(`FLUX Kontext HTTP ${kontextRes.status}: ${errTxt.slice(0, 120)}`);
    }
  }

  const endpoint =
    input.qualityTier === 'draft'
      ? 'https://fal.run/fal-ai/flux/schnell'
      : input.qualityTier === 'master_4k' ||
          input.selectedModelId === 'fal-ai/flux-pro/v1.1-ultra'
        ? 'https://fal.run/fal-ai/flux-pro/v1.1-ultra'
        : 'https://fal.run/fal-ai/flux-pro/v1.1';

  const res = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: {
        Authorization: `Key ${falKey.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: input.masterPrompt,
        image_size: { width: input.width, height: input.height },
        seed: input.seed,
        num_images: 1,
        safety_tolerance: '4',
      }),
    },
    45000
  );

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`fal.ai HTTP ${res.status}: ${txt.slice(0, 120)}`);
  }
  const data = (await res.json()) as {
    images?: Array<{ url?: string }>;
    image?: { url?: string };
  };
  const url = data?.images?.[0]?.url || data?.image?.url;
  if (!url) throw new Error('Ingen URL fra fal.ai');
  return await fetchImageAsDataUrl(url, {}, 25000);
}

/** Feil fra fal med en melding brukeren kan gjøre noe med. */
function explainFalError(status: number, body: string, modelName: string): string {
  if (/content_policy_violation/i.test(body)) {
    return `${modelName} sitt innholdsfilter stoppet bildet. Prøv å formulere det annerledes, eller velg en annen modell.`;
  }
  if (/exhausted balance|insufficient (?:balance|credit|funds)/i.test(body) || status === 402) {
    return 'Kontoen hos fal.ai er tom. Fyll på hos fal.ai, eller velg Gratis.';
  }
  if (status === 401 || status === 403) {
    return `fal.ai godtok ikke nøkkelen for ${modelName}. Sjekk nøkkelen under Innstillinger & Nøkler.`;
  }
  if (status === 429) return `${modelName} har for mange forespørsler akkurat nå. Prøv igjen om litt.`;
  if (status === 504) return `${modelName} brukte for lang tid. Prøv igjen, eller velg en raskere modell.`;
  return `${modelName} svarte med feil ${status}: ${body.slice(0, 160)}`;
}

/** Vercel avviser svar over 4,5 MB. Større bilder sendes som lenke og hentes av nettleseren. */
const MAX_INLINE_IMAGE_CHARS = 4_000_000;

export async function generateViaCatalogModel(
  input: Pick<
    ServerGenerateInput,
    'masterPrompt' | 'width' | 'height' | 'aspectRatio' | 'seed' | 'referenceImageDataUrl'
  >,
  modelId: PaidImageModelId,
  variantId: string | undefined,
  falKey: string
): Promise<{ imageUrl: string; costOre: number }> {
  const { name } = IMAGE_MODELS[modelId];
  const call = buildFalModelCall(modelId, variantId, {
    prompt: input.masterPrompt,
    width: input.width,
    height: input.height,
    aspectRatio: input.aspectRatio ?? '1:1',
    seed: input.seed,
    referenceImageUrl: input.referenceImageDataUrl,
  });

  let status: number;
  let ok: boolean;
  let raw: string;
  try {
    const res = await fetchWithTimeout(
      `https://fal.run/${call.endpoint}`,
      {
        method: 'POST',
        headers: { Authorization: `Key ${falKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(call.body),
      },
      50000
    );
    ({ status, ok } = res);
    raw = await res.text();
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(
        `${name} brukte for lang tid. Prøv igjen eller velg en raskere modell. fal.ai kan likevel ha tatt betalt.`
      );
    }
    throw new Error(`Fikk ikke kontakt med fal.ai for ${name}. Prøv igjen.`);
  }
  if (!ok) throw new Error(explainFalError(status, raw, name));

  const data = JSON.parse(raw) as {
    images?: Array<{ url?: string }>;
    usage?: { cost?: number };
  };
  const url = data.images?.[0]?.url;
  if (!url) throw new Error(`${name} leverte ikke noe bilde.`);

  const cost = data.usage?.cost;
  const costOre =
    typeof cost === 'number' && cost > 0 ? usdToOre(cost) : getImageModelCostOre(modelId, variantId);

  // Bildet er betalt. Klarer vi ikke å hente det her, får nettleseren lenken.
  const imageUrl = await fetchImageAsDataUrl(url, {}, 6000).catch(() => url);
  return { imageUrl: imageUrl.length > MAX_INLINE_IMAGE_CHARS ? url : imageUrl, costOre };
}

async function generateViaTogetherServer(
  input: ServerGenerateInput,
  togetherKey: string
): Promise<string> {
  const model =
    input.qualityTier === 'draft' || input.qualityTier === 'free'
      ? 'black-forest-labs/FLUX.1-schnell'
      : 'black-forest-labs/FLUX.1.1-pro';

  const res = await fetchWithTimeout(
    'https://api.together.xyz/v1/images/generations',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${togetherKey.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        prompt: input.masterPrompt,
        width: clampDim32(input.width),
        height: clampDim32(input.height),
        seed: input.seed,
        steps: input.qualityTier === 'draft' ? 4 : 24,
        n: 1,
        response_format: 'b64_json',
      }),
    },
    40000
  );

  if (!res.ok) {
    throw new Error(`Together AI HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    data?: Array<{ b64_json?: string; url?: string }>;
  };
  const b64 = data?.data?.[0]?.b64_json;
  if (b64) return `data:image/jpeg;base64,${b64}`;
  const url = data?.data?.[0]?.url;
  if (url) return await fetchImageAsDataUrl(url, {}, 20000);
  throw new Error('Tomt svar fra Together AI');
}

async function generateViaOpenAIServer(
  input: ServerGenerateInput,
  openaiKey: string
): Promise<string> {
  const size =
    input.width > input.height
      ? '1792x1024'
      : input.height > input.width
        ? '1024x1792'
        : '1024x1024';

  const res = await fetchWithTimeout(
    'https://api.openai.com/v1/images/generations',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openaiKey.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: input.masterPrompt.slice(0, 3800),
        n: 1,
        size,
        quality: 'hd',
        response_format: 'b64_json',
      }),
    },
    45000
  );

  if (!res.ok) {
    throw new Error(`OpenAI HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    data?: Array<{ b64_json?: string; url?: string }>;
  };
  const b64 = data?.data?.[0]?.b64_json;
  if (b64) return `data:image/png;base64,${b64}`;
  const url = data?.data?.[0]?.url;
  if (url) return await fetchImageAsDataUrl(url, {}, 20000);
  throw new Error('Tomt svar fra OpenAI');
}

async function generateViaGeminiServer(
  input: ServerGenerateInput,
  geminiKey: string
): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(
    geminiKey.trim()
  )}`;
  const res = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        instances: [{ prompt: input.masterPrompt }],
        parameters: { sampleCount: 1 },
      }),
    },
    40000
  );

  if (!res.ok) {
    throw new Error(`Gemini Imagen HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    predictions?: Array<{ bytesBase64Encoded?: string }>;
  };
  const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
  if (!b64) throw new Error('Tomt svar fra Gemini Imagen');
  return `data:image/png;base64,${b64}`;
}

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
  const pinOk = isRequestPinAuthorized(input.accessPin);

  const keys = {
    falKey: rawKeys.falKey?.trim() || (pinOk ? process.env.FAL_KEY?.trim() : '') || '',
    // HF-token er gratis-kvote (ikke betalt per generering), men serverens env-token
    // låses bak PIN når STUDIO_ACCESS_CODE er aktivert.
    hfToken: rawKeys.hfToken?.trim() || (pinOk ? process.env.HF_TOKEN?.trim() : '') || '',
    togetherKey:
      rawKeys.togetherKey?.trim() ||
      (pinOk ? process.env.TOGETHER_API_KEY?.trim() : '') ||
      '',
    openaiKey:
      rawKeys.openaiKey?.trim() ||
      (pinOk ? process.env.OPENAI_API_KEY?.trim() : '') ||
      '',
    geminiKey:
      rawKeys.geminiKey?.trim() ||
      (pinOk ? process.env.GEMINI_API_KEY?.trim() : '') ||
      '',
  };

  // Et eksplisitt modellvalg kjører bare den modellen. Vi bytter aldri i det skjulte.
  if (isPaidImageModel(input.imageModel)) {
    const modelId = input.imageModel;
    const variant = getImageModelVariant(modelId, input.catalogModel?.variantId);
    const { name } = IMAGE_MODELS[modelId];
    const fail = (errorMessage: string): ServerGenerateOutput => ({
      ok: false,
      allowBrowserFallback: false,
      actualCostNok: 0,
      actualCostOre: 0,
      attempts,
      errorMessage,
    });
    const block = getImageModelBlock(modelId, {
      hasFalKey: Boolean(keys.falKey),
      hasOwnPhoto: Boolean(input.referenceImageDataUrl),
    });
    if (block === 'needs_key') {
      return fail(`${name} trenger en nøkkel fra fal.ai. Legg den inn under Innstillinger & Nøkler, eller velg Gratis.`);
    }
    const t0 = Date.now();
    try {
      const result = await generateViaCatalogModel(input, modelId, variant.id, keys.falKey);
      attempts.push({ provider: name, ok: true, ms: Date.now() - t0 });
      return {
        ok: true,
        imageUrl: result.imageUrl,
        providerUsed: name,
        paidUsed: true,
        actualCostNok: result.costOre / 100,
        actualCostOre: result.costOre,
        attempts,
      };
    } catch (err) {
      return fail(err instanceof Error ? err.message : `${name} svarte ikke.`);
    }
  }

  const tierCost = computeTierCost(input.qualityTier);
  // Gratis er gratis, også når brukeren har lagret en betalt nøkkel.
  const wantsPaid = input.qualityTier !== 'free' && input.imageModel !== 'flux_free';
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
    fn: () => Promise<string>
  ): Promise<ServerGenerateOutput | null> => {
    const t0 = Date.now();
    try {
      const imageUrl = await fn();
      attempts.push({ provider: label, ok: true, ms: Date.now() - t0 });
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
  if (keys.falKey?.trim() && wantsPaid) {
    const autoModel = input.catalogModel?.id;
    if (!input.referenceImageDataUrl && isPaidImageModel(autoModel)) {
      let costOre = 0;
      const hit = await runStep(IMAGE_MODELS[autoModel].name, true, async () => {
        const result = await generateViaCatalogModel(
          input,
          autoModel,
          input.catalogModel?.variantId,
          keys.falKey
        );
        costOre = result.costOre;
        return result.imageUrl;
      });
      if (hit) return { ...hit, actualCostOre: costOre, actualCostNok: costOre / 100 };
    }

    const falLabel = input.referenceImageDataUrl
      ? 'fal.ai · FLUX.1 Kontext [Pro] (Bilderedigering)'
      : input.qualityTier === 'draft'
        ? 'fal.ai · FLUX.1 [schnell]'
        : input.qualityTier === 'master_4k'
          ? 'fal.ai · FLUX 1.1 [pro] Ultra (4K)'
          : 'fal.ai · FLUX 1.1 [pro] HD';
    const hit = await runStep(falLabel, true, () =>
      generateViaFalServer(input, keys.falKey!)
    );
    if (hit) return hit;
  }

  // Hvis referansebilde er lastet opp i gratismodus -> prøv gratis bilde-til-bilde først,
  // deretter la nettleseren ta over fra brukerens egen IP/kvote.
  if (input.referenceImageDataUrl) {
    const isVercel = Boolean(process.env.VERCEL);
    const editStartedAt = Date.now();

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
            // Vercel stopper etter 60 s. Bruk det som er igjen, med rom for å hente bildet.
            isVercel ? Math.max(20000, 50000 - (Date.now() - editStartedAt)) : 40000
          )
      );
      if (hitKontextFree) return hitKontextFree;
    }

    // Serveren har prøvd gratis edit-motorer. La nettleseren fortsette (egen IP).
    return {
      ok: false,
      allowBrowserFallback: true,
      attempts,
      errorMessage:
        'Gratis server-redigering er opptatt akkurat nå. Ruter bilderedigering via din nettleser-kvote...',
    };
  }

  if (wantsPaid && keys.togetherKey?.trim()) {
    const hit = await runStep('Together AI · FLUX', true, () =>
      generateViaTogetherServer(input, keys.togetherKey!)
    );
    if (hit) return hit;
  }

  if (wantsPaid && keys.openaiKey?.trim()) {
    const hit = await runStep('OpenAI · DALL·E 3 HD', true, () =>
      generateViaOpenAIServer(input, keys.openaiKey!)
    );
    if (hit) return hit;
  }

  if (wantsPaid && keys.geminiKey?.trim()) {
    const hit = await runStep('Google Imagen 3', true, () =>
      generateViaGeminiServer(input, keys.geminiKey!)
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
      errorMessage:
        'Betalt nivå er valgt, men ingen gyldig betalt API-nøkkel er tilgjengelig. Legg inn nøkkel under Innstillinger & Nøkler, eller bytt til Gratis Studio.',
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
