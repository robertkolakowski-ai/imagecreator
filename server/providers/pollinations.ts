import type { ServerGenerateInput } from './shared';
import { clampDim32, fetchImageAsDataUrl, fetchWithTimeout } from './shared';

/**
 * GRATIS MOTOR 2: Pollinations 2026 Unified + Legacy Flux Endpoints (uten nologo-restriksjon)
 */
export async function generateViaPollinationsServer(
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
