import { StudioGraphExecutionResult } from '@agents/types';

export async function browserDirectAiHorde(trace: StudioGraphExecutionResult): Promise<string> {
  let modelName = 'Flux.1-Schnell fp8 (Compact)';
  let isFlux = true;

  try {
    const mRes = await fetch('https://aihorde.net/api/v2/status/models?type=image&min_count=1');
    if (mRes.ok) {
      const models = (await mRes.json()) as Array<{ name: string; count: number }>;
      const byName = new Map(models.map((m) => [m.name, m]));
      if (byName.get('Flux.1-Schnell fp8 (Compact)')?.count) {
        modelName = 'Flux.1-Schnell fp8 (Compact)';
        isFlux = true;
      } else if (byName.get('Flux.1-Schnell')?.count) {
        modelName = 'Flux.1-Schnell';
        isFlux = true;
      } else {
        for (const xl of ['AlbedoBase XL (SDXL)', 'Juggernaut XL', 'Dreamshaper XL', 'ICBINP XL']) {
          if (byName.get(xl)?.count) {
            modelName = xl;
            isFlux = false;
            break;
          }
        }
      }
    }
  } catch {
    // Behold Flux.1-Schnell fp8 (Compact)
  }

  const maxSide = isFlux ? 896 : 640;
  const scale = maxSide / Math.max(trace.resolvedWidth, trace.resolvedHeight);
  const hordeW = Math.max(384, Math.round((trace.resolvedWidth * scale) / 64) * 64);
  const hordeH = Math.max(384, Math.round((trace.resolvedHeight * scale) / 64) * 64);

  const headers = {
    apikey: '0000000000',
    'Client-Agent': 'ImageCreatorStudio:1.4:browser',
    'Content-Type': 'application/json',
  };

  const submitRes = await fetch('https://aihorde.net/api/v2/generate/async', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      prompt: isFlux
        ? trace.masterPrompt.slice(0, 650)
        : `${trace.masterPrompt.slice(0, 550)} ### ${trace.compiledNegativePrompt.slice(0, 220)}`,
      models: [modelName],
      params: {
        width: hordeW,
        height: hordeH,
        steps: isFlux ? 4 : 20,
        cfg_scale: isFlux ? 1 : 6.5,
        sampler_name: isFlux ? 'k_euler' : 'k_dpmpp_2m',
        seed: String(trace.resolvedSeed),
        n: 1,
      },
      nsfw: false,
      censor_nsfw: true,
      r2: true,
    }),
  });

  if (!submitRes.ok) {
    throw new Error(`AI Horde svarte ${submitRes.status}`);
  }
  const { id } = (await submitRes.json()) as { id?: string };
  if (!id) throw new Error('Mangler jobb-ID fra AI Horde');

  const deadline = Date.now() + 65000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 2500));
    const check = await fetch(`https://aihorde.net/api/v2/generate/check/${id}`, {
      headers,
    });
    if (!check.ok) continue;
    const chk = (await check.json()) as { done?: boolean; faulted?: boolean };
    if (chk.faulted) throw new Error('AI Horde jobb feilet');
    if (chk.done) {
      const st = await fetch(`https://aihorde.net/api/v2/generate/status/${id}`, {
        headers,
      });
      const stJson = (await st.json()) as {
        generations?: Array<{ img?: string }>;
      };
      const img = stJson.generations?.[0]?.img;
      if (!img) throw new Error('Tomt bilde fra AI Horde');
      return img.startsWith('http') ? img : `data:image/webp;base64,${img}`;
    }
  }
  throw new Error('Tidsavbrudd hos AI Horde');
}
