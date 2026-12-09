import type { ServerGenerateInput } from './shared';
import { clampDim32, detectImageMimeFromBuffer, fetchImageAsDataUrl, fetchWithTimeout } from './shared';

/**
 * GRATIS / TOKEN MOTOR: Hugging Face Serverless Inference Router (hvis hf_ token er oppgitt)
 */
export async function generateViaHuggingFaceRouter(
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
