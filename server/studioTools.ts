import { resolveServerKey } from './auth';
import {
  addSpendNok,
  BUDGET_EXHAUSTED_MESSAGE,
  COST_ESTIMATE_NOK,
  isBudgetExhausted,
} from './budget';
import { translateNorwegianSubjectServer } from './translate';

export interface RemoveBgInput {
  imageDataUrl: string;
  falKey?: string;
  hfToken?: string;
  accessPin?: string;
}

export interface RemoveBgOutput {
  ok: boolean;
  allowBrowserFallback?: boolean;
  transparentPngDataUrl?: string;
  providerUsed?: string;
  costOre?: number;
  errorMessage?: string;
}

export interface VideoGenerateInput {
  imageDataUrl: string;
  motionPrompt: string;
  engine: 'cinema_free' | 'ltx_free' | 'ltx_fal' | 'kling_fal';
  falKey?: string;
  hfToken?: string;
  accessPin?: string;
}

export interface VideoGenerateOutput {
  ok: boolean;
  allowBrowserFallback?: boolean;
  videoUrl?: string;
  translatedMotionPrompt: string;
  providerUsed?: string;
  costNok?: number;
  code?: 'budget_exceeded';
  errorMessage?: string;
}

export interface VisionCriticInput {
  imageDataUrl: string;
  originalPrompt: string;
  genre: string;
  geminiKey?: string;
  openaiKey?: string;
  accessPin?: string;
}

export interface VisionCriticOutput {
  ok: boolean;
  usedVisionLlm?: boolean;
  headlineNo?: string;
  strengthsNo?: string[];
  improvementsNo?: string[];
  suggestedKontextPromptNo?: string;
  code?: 'budget_exceeded';
  errorMessage?: string;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 35000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function parseImageDataUrl(dataUrl: string): { blob: Blob; mime: string; b64: string } {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) throw new Error('Ugyldig bilde-dataURL');
  const header = dataUrl.slice(0, commaIdx);
  const b64 = dataUrl.slice(commaIdx + 1);
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const buf = Buffer.from(b64, 'base64');
  return { blob: new Blob([buf], { type: mime }), mime, b64 };
}

async function urlToDataUrl(url: string, mimeFallback = 'image/png'): Promise<string> {
  const res = await fetchWithTimeout(url, { method: 'GET' }, 25000);
  if (!res.ok) throw new Error(`HTTP ${res.status} ved henting av fil`);
  const arr = await res.arrayBuffer();
  const buf = Buffer.from(arr);
  const ct = res.headers.get('content-type')?.split(';')[0]?.trim() || mimeFallback;
  return `data:${ct};base64,${buf.toString('base64')}`;
}

/**
 * 1-Klikks Bakgrunnsfjerner (fal.ai BiRefNet v2 -> Gratis HuggingFace BiRefNet ZeroGPU -> Nettleser-fallback)
 */
export async function executeBackgroundRemoval(
  input: RemoveBgInput
): Promise<RemoveBgOutput> {
  let falKey = input.falKey?.trim() || resolveServerKey('fal', input.accessPin) || '';
  const hfToken = input.hfToken?.trim() || resolveServerKey('hf', input.accessPin) || '';
  const falIsServerKey = Boolean(falKey) && !input.falKey?.trim();
  let budgetBlocked = false;
  if (falIsServerKey && (await isBudgetExhausted())) {
    // Dagsbudsjettet for serverens betalte nøkler er brukt opp: hopp over fal.ai, bruk gratis motor.
    falKey = '';
    budgetBlocked = true;
  }

  // 1. Hvis FAL_KEY er tilgjengelig (~2 øre, ekstremt presis rundt hårstrå!)
  if (falKey) {
    try {
      const res = await fetchWithTimeout(
        'https://fal.run/fal-ai/birefnet/v2',
        {
          method: 'POST',
          headers: {
            Authorization: `Key ${falKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            image_url: input.imageDataUrl,
            model: 'Portrait',
            operating_resolution: '1024x1024',
            output_format: 'png',
            refine_foreground: true,
          }),
        },
        32000
      );
      if (res.ok) {
        const data = (await res.json()) as { image?: { url?: string } };
        if (data?.image?.url) {
          const pngDataUrl = data.image.url.startsWith('data:')
            ? data.image.url
            : await urlToDataUrl(data.image.url, 'image/png');
          if (falIsServerKey) await addSpendNok(COST_ESTIMATE_NOK.removeBg);
          return {
            ok: true,
            transparentPngDataUrl: pngDataUrl,
            providerUsed: 'fal.ai · BiRefNet v2 Portrait',
            costOre: 2,
          };
        }
      }
    } catch {
      // Fall tilbake til gratis BiRefNet ZeroGPU
    }
  }

  // 2. Gratis BiRefNet på HuggingFace ZeroGPU (not-lain/background-removal)
  try {
    const { Client } = await import('@gradio/client');
    const validToken = hfToken.startsWith('hf_')
      ? (hfToken as `hf_${string}`)
      : undefined;

    const client = await Promise.race([
      Client.connect(
        'not-lain/background-removal',
        validToken ? { token: validToken } : undefined
      ),
      new Promise<never>((_, rej) =>
        setTimeout(() => rej(new Error('Tidsavbrudd mot BiRefNet')), 10000)
      ),
    ]);

    try {
      const { blob } = parseImageDataUrl(input.imageDataUrl);
      const result = await Promise.race([
        client.predict('/image', { image: blob }),
        new Promise<never>((_, rej) =>
          setTimeout(() => rej(new Error('Tidsavbrudd under utklipping')), 22000)
        ),
      ]);

      const arr = result.data as unknown[];
      const first = Array.isArray(arr?.[0]) ? (arr[0] as unknown[])[0] : arr?.[0];
      if (typeof first === 'string' && first.startsWith('data:image/')) {
        return {
          ok: true,
          transparentPngDataUrl: first,
          providerUsed: 'BiRefNet · ZeroGPU (Gratis)',
          costOre: 0,
        };
      }
      const fObj = first as { url?: string; path?: string; data?: string } | undefined;
      if (fObj?.data && fObj.data.startsWith('data:image/')) {
        return {
          ok: true,
          transparentPngDataUrl: fObj.data,
          providerUsed: 'BiRefNet · ZeroGPU (Gratis)',
          costOre: 0,
        };
      }
      let fileUrl = fObj?.url || '';
      if (!fileUrl && fObj?.path && client.config?.root) {
        fileUrl = `${client.config.root.replace(/\/$/, '')}/gradio_api/file=${fObj.path}`;
      }
      if (fileUrl) {
        const pngDataUrl = await urlToDataUrl(fileUrl, 'image/png');
        return {
          ok: true,
          transparentPngDataUrl: pngDataUrl,
          providerUsed: 'BiRefNet · ZeroGPU (Gratis)',
          costOre: 0,
        };
      }
    } finally {
      try {
        client.close();
      } catch {
        // Ignorer
      }
    }
  } catch {
    // Ruter til nettleserens egen IP-kvote / lokal utklippsmotor
  }

  return {
    ok: false,
    allowBrowserFallback: true,
    errorMessage: budgetBlocked
      ? `${BUDGET_EXHAUSTED_MESSAGE} Ruter bakgrunnsfjerning via gratis motor i nettleseren...`
      : 'Ruter bakgrunnsfjerning direkte via nettleser...',
  };
}

/**
 * Bilde-til-Video på server (fal.ai Kling 2.6 Pro / LTX-Video -> Gratis LTX ZeroGPU -> Nettleser-fallback)
 */
export async function executeImageToVideo(
  input: VideoGenerateInput
): Promise<VideoGenerateOutput> {
  const translatedMotionPrompt = await translateNorwegianSubjectServer(
    input.motionPrompt || 'subtle cinematic camera push-in, natural atmospheric movement'
  );

  if (input.engine === 'cinema_free') {
    return {
      ok: false,
      allowBrowserFallback: true,
      translatedMotionPrompt,
    };
  }

  const falKey = input.falKey?.trim() || resolveServerKey('fal', input.accessPin) || '';
  const falIsServerKey = Boolean(falKey) && !input.falKey?.trim();

  if (
    falKey &&
    falIsServerKey &&
    (input.engine === 'kling_fal' || input.engine === 'ltx_fal') &&
    (await isBudgetExhausted())
  ) {
    return {
      ok: false,
      allowBrowserFallback: true,
      translatedMotionPrompt,
      code: 'budget_exceeded',
      errorMessage: BUDGET_EXHAUSTED_MESSAGE,
    };
  }

  if (falKey && (input.engine === 'kling_fal' || input.engine === 'ltx_fal')) {
    try {
      if (input.engine === 'kling_fal') {
        const klingRes = await fetchWithTimeout(
          'https://fal.run/fal-ai/kling-video/v2.6/pro/image-to-video',
          {
            method: 'POST',
            headers: {
              Authorization: `Key ${falKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              start_image_url: input.imageDataUrl,
              prompt: translatedMotionPrompt,
              duration: '5',
              cfg_scale: 0.5,
            }),
          },
          52000
        );
        if (klingRes.ok) {
          const kd = (await klingRes.json()) as { video?: { url?: string } };
          if (kd?.video?.url) {
            if (falIsServerKey) await addSpendNok(COST_ESTIMATE_NOK.videoKling);
            return {
              ok: true,
              videoUrl: kd.video.url,
              translatedMotionPrompt,
              providerUsed: 'fal.ai · Kling 2.6 Pro Video',
              costNok: 3.8,
            };
          }
        }
      }

      // LTX-Video (enten valgt direkte eller som rask fallback)
      const ltxRes = await fetchWithTimeout(
        'https://fal.run/fal-ai/ltx-video/image-to-video',
        {
          method: 'POST',
          headers: {
            Authorization: `Key ${falKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            image_url: input.imageDataUrl,
            prompt: translatedMotionPrompt,
            num_inference_steps: 30,
            guidance_scale: 3,
          }),
        },
        48000
      );
      if (ltxRes.ok) {
        const ld = (await ltxRes.json()) as { video?: { url?: string } };
        if (ld?.video?.url) {
          if (falIsServerKey) await addSpendNok(COST_ESTIMATE_NOK.videoLtx);
          return {
            ok: true,
            videoUrl: ld.video.url,
            translatedMotionPrompt,
            providerUsed: 'fal.ai · LTX-Video AI',
            costNok: 1.6,
          };
        }
      }
    } catch (err) {
      return {
        ok: false,
        allowBrowserFallback: true,
        translatedMotionPrompt,
        errorMessage: err instanceof Error ? err.message : 'Video-API tidsavbrudd',
      };
    }
  }

  return {
    ok: false,
    allowBrowserFallback: true,
    translatedMotionPrompt,
  };
}

/**
 * Multimodal AI Foto-Regissør (bruker Gemini 2.0 Flash eller GPT-4o-mini Vision hvis nøkkel er satt)
 */
export async function executeVisionPhotoCritic(
  input: VisionCriticInput
): Promise<VisionCriticOutput> {
  let geminiKey =
    input.geminiKey?.trim() || resolveServerKey('gemini', input.accessPin) || '';
  let openaiKey =
    input.openaiKey?.trim() || resolveServerKey('openai', input.accessPin) || '';
  const geminiIsServerKey = Boolean(geminiKey) && !input.geminiKey?.trim();
  const openaiIsServerKey = Boolean(openaiKey) && !input.openaiKey?.trim();
  let budgetBlocked = false;
  if ((geminiIsServerKey || openaiIsServerKey) && (await isBudgetExhausted())) {
    if (geminiIsServerKey) geminiKey = '';
    if (openaiIsServerKey) openaiKey = '';
    budgetBlocked = true;
  }

  const systemPrompt = `Du er en prisvinnende norsk fotograf og AI-bilderegissør. Vurder dette bildet opp mot brukerens intensjon: "${input.originalPrompt}" (Sjanger: ${input.genre}).
Svar KUN med gyldig JSON på denne formen:
{
  "headlineNo": "Én presis oppsummeringssetning på norsk",
  "strengthsNo": ["Styrke 1 på norsk", "Styrke 2 på norsk"],
  "improvementsNo": ["Konkret forbedringsgrep 1 på norsk", "Konkret forbedringsgrep 2 på norsk"],
  "suggestedKontextPromptNo": "En ferdig norsk redigeringsinstruks for FLUX Kontext som forbedrer bildet mens hovedmotivet/ansiktet beholdes uendret"
}`;

  if (geminiKey) {
    try {
      const { mime, b64 } = parseImageDataUrl(input.imageDataUrl);
      const res = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: systemPrompt },
                  { inlineData: { mimeType: mime, data: b64 } },
                ],
              },
            ],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        },
        18000
      );
      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const rawTxt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const parsed = JSON.parse(rawTxt) as VisionCriticOutput;
        if (geminiIsServerKey) await addSpendNok(COST_ESTIMATE_NOK.critic);
        return { ...parsed, ok: true, usedVisionLlm: true };
      }
    } catch {
      // Fall tilbake til OpenAI eller optisk piksel-analysator
    }
  }

  if (openaiKey) {
    try {
      const res = await fetchWithTimeout(
        'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openaiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            response_format: { type: 'json_object' },
            messages: [
              {
                role: 'user',
                content: [
                  { type: 'text', text: systemPrompt },
                  { type: 'image_url', image_url: { url: input.imageDataUrl } },
                ],
              },
            ],
          }),
        },
        18000
      );
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const rawTxt = data?.choices?.[0]?.message?.content || '';
        const parsed = JSON.parse(rawTxt) as VisionCriticOutput;
        if (openaiIsServerKey) await addSpendNok(COST_ESTIMATE_NOK.critic);
        return { ...parsed, ok: true, usedVisionLlm: true };
      }
    } catch {
      // Fall tilbake til lokal optisk pikselanalyse
    }
  }

  return budgetBlocked
    ? { ok: false, usedVisionLlm: false, code: 'budget_exceeded', errorMessage: BUDGET_EXHAUSTED_MESSAGE }
    : { ok: false, usedVisionLlm: false };
}
