import type { ServerGenerateInput } from './shared';
import { fetchImageAsDataUrl, fetchWithTimeout } from './shared';

/**
 * BETALTE / PERSONLIGE API-MOTORER (Kjøres trygt fra Node-backend uten CORS-problemer)
 */
export async function generateViaFalServer(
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

  // 2. Hvis bruker lager Logo / Vektor / Skarp tekst med Ideogram V3 eller Recraft V3
  if (
    input.selectedModelId === 'fal-ai/recraft-v3' ||
    input.selectedModelId === 'fal-ai/ideogram/v3'
  ) {
    const specEndpoint = `https://fal.run/${input.selectedModelId}`;
    const specRes = await fetchWithTimeout(
      specEndpoint,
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
        }),
      },
      40000
    );
    if (specRes.ok) {
      const sData = (await specRes.json()) as {
        images?: Array<{ url?: string }>;
        image?: { url?: string };
      };
      const sUrl = sData?.images?.[0]?.url || sData?.image?.url;
      if (sUrl) return await fetchImageAsDataUrl(sUrl, {}, 25000);
    }
    // Fallback videre til FLUX 1.1 Pro dersom spesialist-endepunktet avviste parametre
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
