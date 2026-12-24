import { isRequestPinAuthorized } from './auth';

export interface ServerUpscaleInput {
  imageDataUrl: string;
  factor?: number;
  falKey?: string;
  accessPin?: string;
}

export interface ServerUpscaleOutput {
  ok: boolean;
  imageUrl?: string;
  providerUsed?: string;
  allowClientFallback?: boolean;
  errorMessage?: string;
}

function isDataUrl(s: string): boolean {
  return s.startsWith('data:image/');
}

/**
 * Ekte AI-oppskalering: bruker fal.ai Real-ESRGAN når en FAL_KEY er konfigurert,
 * ellers signaliserer vi at klienten kan bruke sin egne høykvalitets canvas-oppskalering.
 */
export async function executeServerUpscale(
  input: ServerUpscaleInput
): Promise<ServerUpscaleOutput> {
  if (!isDataUrl(input.imageDataUrl)) {
    return { ok: false, allowClientFallback: true, errorMessage: 'Ugyldig bilde-dataURL' };
  }

  const pinOk = isRequestPinAuthorized(input.accessPin);
  const falKey =
    input.falKey?.trim() ||
    (pinOk ? process.env.FAL_KEY?.trim() : '') ||
    '';

  if (!falKey) {
    return {
      ok: false,
      allowClientFallback: true,
      errorMessage: 'Ingen FAL_KEY konfigurert – bruker lokal oppskalering.',
    };
  }

  try {
    const res = await fetch('https://fal.run/fal-ai/esrgan', {
      method: 'POST',
      headers: {
        Authorization: `Key ${falKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image_url: input.imageDataUrl,
        scale: Math.min(4, Math.max(2, Number(input.factor || 4))),
        output_format: 'png',
      }),
    });

    if (!res.ok) {
      const txt = await res.text();
      return {
        ok: false,
        allowClientFallback: true,
        errorMessage: `fal.ai ESRGAN HTTP ${res.status}: ${txt.slice(0, 120)}`,
      };
    }

    const data = (await res.json()) as {
      image?: { url?: string };
      images?: Array<{ url?: string }>;
    };
    const url = data?.image?.url || data?.images?.[0]?.url;
    if (!url) {
      return {
        ok: false,
        allowClientFallback: true,
        errorMessage: 'Ingen URL fra fal.ai ESRGAN',
      };
    }

    const imgRes = await fetch(url);
    if (!imgRes.ok) {
      return { ok: false, allowClientFallback: true, errorMessage: 'Kunne ikke hente oppskalert bilde' };
    }
    const buf = Buffer.from(await imgRes.arrayBuffer());
    const mime = imgRes.headers.get('content-type')?.split(';')[0]?.trim() || 'image/png';
    return {
      ok: true,
      imageUrl: `data:${mime};base64,${buf.toString('base64')}`,
      providerUsed: 'fal.ai · Real-ESRGAN 4K',
    };
  } catch (err) {
    return {
      ok: false,
      allowClientFallback: true,
      errorMessage: err instanceof Error ? err.message : 'ESRGAN-feil',
    };
  }
}
