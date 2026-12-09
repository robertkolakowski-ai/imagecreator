import { Client } from '@gradio/client';
import { StudioGraphExecutionResult } from '@agents/types';

function clampDim32(v: number): number {
  const clamped = Math.max(512, Math.min(1536, v));
  return Math.round(clamped / 32) * 32;
}

/**
 * Nettleser-direkte FLUX ZeroGPU (bruker brukerens egen personlige IP-kvote)
 */
export async function browserDirectGradioFlux(
  trace: StudioGraphExecutionResult,
  hfToken?: string,
  spaceId:
    | 'black-forest-labs/FLUX.1-schnell'
    | 'multimodalart/FLUX.1-merged' = 'black-forest-labs/FLUX.1-schnell'
): Promise<string> {
  const validToken =
    hfToken && hfToken.trim().startsWith('hf_') ? (hfToken.trim() as `hf_${string}`) : undefined;

  const client = await Client.connect(spaceId, validToken ? { token: validToken } : undefined);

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
