import { Client } from '@gradio/client';
import { StudioGraphExecutionResult } from '@agents/types';

export async function extractGradioFirstImageDataUrl(resultData: unknown): Promise<string> {
  const dataArr = resultData as unknown[];
  const rawFirst = Array.isArray(dataArr?.[0]) ? (dataArr[0] as unknown[])[0] : dataArr?.[0];
  const first = rawFirst as
    { url?: string; data?: string; image?: { url?: string } } | string | undefined;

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
export async function browserSmartGradioImageEdit(
  spaceId: string,
  trace: StudioGraphExecutionResult,
  referenceImageDataUrl: string,
  hfToken?: string,
  defaultSteps = 8,
  defaultGuidance = 1.5
): Promise<string> {
  const validToken =
    hfToken && hfToken.trim().startsWith('hf_') ? (hfToken.trim() as `hf_${string}`) : undefined;

  const imgRes = await fetch(referenceImageDataUrl);
  const imageBlob = await imgRes.blob();

  const client = await Client.connect(spaceId, validToken ? { token: validToken } : undefined);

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
          payload[name] = defaultSteps;
        } else if (name === 'true_guidance_scale' || name === 'guidance_scale') {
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

export async function browserDirectQwenFastEdit(
  trace: StudioGraphExecutionResult,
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

export async function browserDirectKontextEdit(
  trace: StudioGraphExecutionResult,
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

export async function browserDirectQwenOfficialEdit(
  trace: StudioGraphExecutionResult,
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
