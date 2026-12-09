import type { ServerGenerateInput } from './shared';
import { fetchImageAsDataUrl, fetchWithTimeout } from './shared';

export async function generateViaOpenAIServer(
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
