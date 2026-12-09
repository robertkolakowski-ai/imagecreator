import type { ServerGenerateInput } from './shared';
import { clampDim32, fetchImageAsDataUrl, fetchWithTimeout } from './shared';

export async function generateViaTogetherServer(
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
