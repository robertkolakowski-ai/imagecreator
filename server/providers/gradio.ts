import type { ServerGenerateInput } from './shared';
import { clampDim32, fetchImageAsDataUrl, fetchWithTimeout } from './shared';

/**
 * GRATIS MOTOR 1: Offisiell Black Forest Labs FLUX.1-schnell på Hugging Face ZeroGPU
 */
export async function generateViaGradioFluxSpace(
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

export function dataUrlToImageBlob(dataUrl: string): Blob {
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

export async function generateViaGradioQwenFastEdit(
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
export async function generateViaGradioKontextEdit(
  input: ServerGenerateInput,
  hfToken?: string,
  maxWaitMs = 36000
): Promise<string> {
  if (!input.referenceImageDataUrl) {
    throw new Error('Mangler opplastet bilde for FLUX Kontext');
  }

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
    const predictTimeout = Math.max(12000, maxWaitMs - connectTimeout);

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
