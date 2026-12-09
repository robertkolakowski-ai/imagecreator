import type { ServerGenerateInput } from './shared';
import { clampDim32, fetchImageAsDataUrl, fetchWithTimeout } from './shared';

/**
 * GRATIS MOTOR 3: AI Horde (100 % nøkkelfritt åpent GPU-fellesskap med apikey 0000000000)
 * Velger automatisk beste aktive FLUX.1-Schnell eller SDXL fotomodell (aldri gammel SD 1.5!).
 */
export async function pickBestOnlineHordeModel(): Promise<{
  modelName: string;
  isFlux: boolean;
}> {
  try {
    const res = await fetchWithTimeout(
      'https://aihorde.net/api/v2/status/models?type=image&min_count=1',
      { method: 'GET' },
      5000
    );
    if (res.ok) {
      const models = (await res.json()) as Array<{
        name: string;
        count: number;
        queued: number;
      }>;
      const byName = new Map(models.map((m) => [m.name, m]));

      // 1. Foretrekk ekte FLUX.1-Schnell (kun 4 steg -> lynraskt og svært lav kudos-kost!)
      for (const fluxCandidate of [
        'Flux.1-Schnell fp8 (Compact)',
        'Flux.1-Schnell',
      ]) {
        const hit = byName.get(fluxCandidate);
        if (hit && hit.count >= 1) {
          return { modelName: hit.name, isFlux: true };
        }
      }

      // 2. Ellers velg beste aktive SDXL-modell med ledige arbeidere
      for (const xlCandidate of [
        'AlbedoBase XL (SDXL)',
        'Juggernaut XL',
        'Dreamshaper XL',
        'ICBINP XL',
        'Animagine XL',
      ]) {
        const hit = byName.get(xlCandidate);
        if (hit && hit.count >= 1) {
          return { modelName: hit.name, isFlux: false };
        }
      }
    }
  } catch {
    // Fallback til kjent Flux.1-Schnell modellnavn
  }
  return { modelName: 'Flux.1-Schnell fp8 (Compact)', isFlux: true };
}

export async function generateViaAiHorde(
  input: ServerGenerateInput,
  maxWaitMs = 52000
): Promise<string> {
  const chosen = await pickBestOnlineHordeModel();

  // Flux.1-Schnell bruker kun 4 steg -> tillater høyere oppløsning (opptil 896px) gratis!
  const maxSide = chosen.isFlux ? 896 : 640;
  const scale = maxSide / Math.max(input.width, input.height);
  const hordeW = Math.max(384, Math.round((input.width * scale) / 64) * 64);
  const hordeH = Math.max(384, Math.round((input.height * scale) / 64) * 64);

  const combinedPrompt = chosen.isFlux
    ? input.masterPrompt.slice(0, 650)
    : `${input.masterPrompt.slice(0, 550)} ### ${input.negativePrompt.slice(0, 240)}`;

  const headers = {
    apikey: process.env.HORDE_API_KEY?.trim() || '0000000000',
    'Client-Agent': 'ImageCreatorStudio:1.3:github.com/robertkolakowski-ai/imagecreator',
    'Content-Type': 'application/json',
  };

  const submitRes = await fetchWithTimeout(
    'https://aihorde.net/api/v2/generate/async',
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        prompt: combinedPrompt,
        models: [chosen.modelName],
        params: {
          width: hordeW,
          height: hordeH,
          steps: chosen.isFlux ? 4 : 20,
          cfg_scale: chosen.isFlux ? 1 : 6.5,
          sampler_name: chosen.isFlux ? 'k_euler' : 'k_dpmpp_2m',
          seed: String(input.seed),
          n: 1,
        },
        nsfw: false,
        censor_nsfw: true,
        r2: true,
      }),
    },
    15000
  );

  if (!submitRes.ok) {
    const txt = await submitRes.text();
    throw new Error(`AI Horde (${chosen.modelName}) HTTP ${submitRes.status}: ${txt.slice(0, 90)}`);
  }

  const submitJson = (await submitRes.json()) as { id?: string };
  const jobId = submitJson.id;
  if (!jobId) {
    throw new Error('AI Horde returnerte ingen jobb-ID');
  }

  const deadline = Date.now() + Math.max(12000, maxWaitMs);
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 2400));
    const checkRes = await fetchWithTimeout(
      `https://aihorde.net/api/v2/generate/check/${jobId}`,
      { headers },
      10000
    );
    if (!checkRes.ok) continue;
    const checkData = (await checkRes.json()) as {
      done?: boolean;
      faulted?: boolean;
      is_possible?: boolean;
    };
    if (checkData.faulted || checkData.is_possible === false) {
      throw new Error('AI Horde kunne ikke fullføre genereringen');
    }
    if (checkData.done) {
      const statusRes = await fetchWithTimeout(
        `https://aihorde.net/api/v2/generate/status/${jobId}`,
        { headers },
        15000
      );
      if (!statusRes.ok) {
        throw new Error(`AI Horde status HTTP ${statusRes.status}`);
      }
      const statusData = (await statusRes.json()) as {
        generations?: Array<{ img?: string }>;
      };
      const imgField = statusData.generations?.[0]?.img;
      if (!imgField) {
        throw new Error('AI Horde returnerte tomt bilde');
      }
      if (imgField.startsWith('http')) {
        return await fetchImageAsDataUrl(imgField, {}, 20000);
      }
      return `data:image/webp;base64,${imgField}`;
    }
  }

  throw new Error('AI Horde tidsavbrudd (kø for lang)');
}
