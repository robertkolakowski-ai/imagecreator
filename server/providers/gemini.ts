import type { ServerGenerateInput } from './shared';
import { fetchWithTimeout } from './shared';

export async function generateViaGeminiServer(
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
