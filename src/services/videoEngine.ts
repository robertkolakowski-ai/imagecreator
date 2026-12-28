import { requestHeaders } from './accountKeys';
import { UserError } from './errors';
import { formatOre } from '@agents/studio-graph/imageModels';
import { ProviderApiKeys } from '../types/studio';

export type VideoMotionPresetId =
  | 'dolly_in'
  | 'portrait_breathe'
  | 'nordic_pan'
  | 'cinema_crane'
  | 'dramatic_pullback';

export type VideoEngineChoice =
  | 'cinema_free'
  | 'ltx_free'
  | 'ltx_fal'
  | 'kling_fal';

/** Priser fra fal.ai 25.12.2026, regnet om med 10 kr per dollar. Kling er uten lyd. */
export const VIDEO_MODELS: Array<{
  id: VideoEngineChoice;
  name: string;
  maker: string;
  chooseWhen: string;
  costNok: number;
}> = [
  {
    id: 'cinema_free',
    name: 'Kamerabevegelse',
    maker: 'Lages på enheten din',
    chooseWhen: 'Når du vil ha en rolig video med en gang. Kameraet beveger seg, men motivet står stille.',
    costNok: 0,
  },
  {
    id: 'ltx_free',
    name: 'LTX-Video, gratis',
    maker: 'Lightricks',
    chooseWhen: 'Når motivet skal bevege seg uten at det koster noe. Er køen full, får du kamerabevegelse i stedet.',
    costNok: 0,
  },
  {
    id: 'ltx_fal',
    name: 'LTX-Video',
    maker: 'Lightricks',
    chooseWhen: 'Når motivet skal bevege seg, og du vil prøve flere ganger for en lav pris.',
    costNok: 0.2,
  },
  {
    id: 'kling_fal',
    name: 'Kling 2.6 Pro',
    maker: 'Kuaishou',
    chooseWhen: 'Når videoen skal se best mulig ut, med jevne bevegelser. Dyrest av disse.',
    costNok: 3.5,
  },
];

export const videoPriceLabel = (nok: number): string =>
  nok === 0 ? 'Gratis' : `ca. ${formatOre(Math.round(nok * 100))}`;

export type AtmosphereParticleEffect = 'none' | 'light_dust' | 'snow' | 'rain';

export interface VideoMotionPreset {
  id: VideoMotionPresetId;
  label: string;
  subtitle: string;
  aiMotionPromptNo: string;
}

export const VIDEO_MOTION_PRESETS: VideoMotionPreset[] = [
  {
    id: 'dolly_in',
    label: 'Rolig zoom inn',
    subtitle: 'Kameraet glir mot motivet',
    aiMotionPromptNo:
      'Rolig, jevn filmatisk kamerabevegelse fremover mot hovedmotivet med naturlig dybde og levende lys',
  },
  {
    id: 'portrait_breathe',
    label: 'Levende portrett',
    subtitle: 'Små bevegelser, vind i håret og rolig pust',
    aiMotionPromptNo:
      'Personen blunker rolig med et svakt naturlig smil mens en lett bris beveger håret forsiktig, stabilt 85mm portrettkamera',
  },
  {
    id: 'nordic_pan',
    label: 'Sveip til siden',
    subtitle: 'Passer til landskap og by',
    aiMotionPromptNo:
      'Myk horisontal kamerapanorering over landskapet mens skyer og vannspeilinger beveger seg rolig og realistisk',
  },
  {
    id: 'cinema_crane',
    label: 'Løft oppover',
    subtitle: 'Passer til bygninger og fjell',
    aiMotionPromptNo:
      'Storslått kranbevegelse som løfter kameraet rolig oppover og avslører arkitekturen og himmelen i bakgrunnen',
  },
  {
    id: 'dramatic_pullback',
    label: 'Zoom ut',
    subtitle: 'Starter tett på og viser hele motivet',
    aiMotionPromptNo:
      'Kameraet trekker seg rolig bakover fra nærbilde for å avsløre hele omgivelsene i filmatisk lys',
  },
];

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Kunne ikke laste startbilde for video'));
    img.src = src;
  });
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

/**
 * 100 % Gratis, køfri 30fps HD Kino-Kameramotor i nettleseren (MediaRecorder WebM/MP4).
 * Fungerer øyeblikkelig uten API-nøkkel og gir myke kamerabaner + valgfri atmosfære (snø, regn, lysstøv).
 */
async function renderBrowserCinemaVideo(
  imageUrl: string,
  motionId: VideoMotionPresetId,
  atmosphere: AtmosphereParticleEffect,
  durationSec = 5,
  onStatus?: (msg: string) => void
): Promise<{ videoUrl: string; mimeExtension: 'mp4' | 'webm' }> {
  const img = await loadHtmlImage(imageUrl);

  // Velg HD-dimensjon som matcher bildets proporsjoner (maks 1280 på lengste side, delelig på 2)
  const maxSide = 1280;
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(480, Math.floor((img.naturalWidth * scale) / 2) * 2);
  const h = Math.max(480, Math.floor((img.naturalHeight * scale) / 2) * 2);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const mimeCandidates = [
    'video/mp4;codecs=avc1',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const chosenMime =
    mimeCandidates.find(
      (m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)
    ) || 'video/webm';

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, {
    mimeType: chosenMime,
    videoBitsPerSecond: 6_500_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  // Klargjør atmosfæriske partikler (lysstøv / snø / regn)
  const particles = Array.from({ length: atmosphere === 'none' ? 0 : 65 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 1.2 + Math.random() * 2.8,
    vx: (Math.random() - 0.5) * 0.7,
    vy:
      atmosphere === 'rain'
        ? 9 + Math.random() * 6
        : atmosphere === 'snow'
          ? 1.2 + Math.random() * 1.8
          : -0.35 - Math.random() * 0.5,
    alpha: 0.18 + Math.random() * 0.45,
  }));

  return await new Promise((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Videoopptaker feilet i nettleseren'));
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: chosenMime });
      const url = URL.createObjectURL(blob);
      resolve({
        videoUrl: url,
        mimeExtension: chosenMime.includes('mp4') ? 'mp4' : 'webm',
      });
    };

    recorder.start(200);
    const totalMs = durationSec * 1000;
    const startAt = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startAt;
      const rawT = Math.min(1, elapsed / totalMs);
      const t = easeInOutSine(rawT);

      const pct = Math.min(99, Math.round(rawT * 100));
      onStatus?.(`Rendrer 5 sek HD kinovideo (${pct} %)...`);

      let zoom = 1.0;
      let offsetX = 0;
      let offsetY = 0;

      if (motionId === 'dolly_in') {
        zoom = 1.0 + 0.14 * t;
      } else if (motionId === 'dramatic_pullback') {
        zoom = 1.16 - 0.15 * t;
      } else if (motionId === 'nordic_pan') {
        zoom = 1.12;
        offsetX = (t - 0.5) * w * 0.085;
      } else if (motionId === 'cinema_crane') {
        zoom = 1.12;
        offsetY = (0.5 - t) * h * 0.085;
      } else if (motionId === 'portrait_breathe') {
        zoom = 1.03 + 0.05 * Math.sin(rawT * Math.PI);
        offsetY = -t * h * 0.025;
      }

      ctx.clearRect(0, 0, w, h);
      const drawW = w * zoom;
      const drawH = h * zoom;
      const dx = (w - drawW) / 2 + offsetX;
      const dy = (h - drawH) / 2 + offsetY;
      ctx.drawImage(img, dx, dy, drawW, drawH);

      // Tegn partikler hvis valgt
      if (atmosphere !== 'none') {
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y > h + 10) p.y = -10;
          if (p.y < -10) p.y = h + 10;
          if (p.x > w + 10) p.x = -10;
          if (p.x < -10) p.x = w + 10;

          if (atmosphere === 'rain') {
            ctx.strokeStyle = `rgba(210, 230, 255, ${p.alpha * 0.65})`;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - 2, p.y + 13);
            ctx.stroke();
          } else {
            ctx.fillStyle =
              atmosphere === 'snow'
                ? `rgba(255, 255, 255, ${p.alpha})`
                : `rgba(255, 224, 165, ${p.alpha * 0.75})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Subtil optisk film-vignett
      const vig = ctx.createRadialGradient(
        w / 2,
        h / 2,
        Math.min(w, h) * 0.35,
        w / 2,
        h / 2,
        Math.max(w, h) * 0.75
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      if (rawT < 1) {
        requestAnimationFrame(tick);
      } else {
        recorder.stop();
      }
    };

    requestAnimationFrame(tick);
  });
}

/**
 * Prøver gratis LTX-Video AI på HuggingFace ZeroGPU direkte fra nettleseren
 */
async function tryBrowserFreeLtxVideo(
  imageDataUrl: string,
  englishPrompt: string,
  hfToken?: string
): Promise<string> {
  const validToken =
    hfToken && hfToken.trim().startsWith('hf_')
      ? (hfToken.trim() as `hf_${string}`)
      : undefined;

  const imgRes = await fetch(imageDataUrl);
  const blob = await imgRes.blob();

  const { Client } = await import('@gradio/client');
  const client = await Client.connect(
    'Lightricks/ltx-video-distilled',
    validToken ? { token: validToken } : undefined
  );

  try {
    const result = await client.predict('/image_to_video', {
      prompt: englishPrompt,
      negative_prompt: 'low quality, worst quality, deformed, distorted, motion smear',
      input_image_filepath: blob,
      height_ui: 512,
      width_ui: 704,
      mode: 'image-to-video',
      duration_ui: 4,
      ui_frames_to_use: 9,
      seed_ui: Math.floor(Math.random() * 1000000),
      randomize_seed: true,
      ui_guidance_scale: 3,
      improve_texture_flag: true,
    });

    const arr = result.data as unknown[];
    const first = arr?.[0] as { video?: { url?: string }; url?: string } | undefined;
    const url = first?.video?.url || first?.url;
    if (url) return url;
    throw new Error('Ingen video-URL returnert fra LTX ZeroGPU');
  } finally {
    try {
      client.close();
    } catch {
      // Ignorer
    }
  }
}

export async function generateStudioVideo(params: {
  sourceImageUrl: string;
  motionPresetId: VideoMotionPresetId;
  customMotionPromptNo: string;
  atmosphere: AtmosphereParticleEffect;
  engine: VideoEngineChoice;
  apiKeys: ProviderApiKeys;
  onStatus?: (msg: string) => void;
}): Promise<{
  videoUrl: string;
  providerUsed: string;
  costNok: number;
  extension: 'mp4' | 'webm';
}> {
  const {
    sourceImageUrl,
    motionPresetId,
    customMotionPromptNo,
    atmosphere,
    engine,
    apiKeys,
    onStatus,
  } = params;

  // Hvis bruker valgte øyeblikkelig gratis Kino-Kameramotor (0 kr, 5 sek, ingen kø!)
  if (engine === 'cinema_free') {
    const rendered = await renderBrowserCinemaVideo(
      sourceImageUrl,
      motionPresetId,
      atmosphere,
      5,
      onStatus
    );
    return {
      videoUrl: rendered.videoUrl,
      providerUsed: 'Studio Kino-Kameramotor 30fps HD (Gratis)',
      costNok: 0,
      extension: rendered.mimeExtension,
    };
  }

  // Konverter startbildet til komprimert JPEG dataURL for AI-videomotorene
  onStatus?.('Forbereder startbilde og oversetter norsk bevegelsesregi...');
  const img = await loadHtmlImage(sourceImageUrl);
  const scale = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * scale);
  c.height = Math.round(img.naturalHeight * scale);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  const jpegDataUrl = c.toDataURL('image/jpeg', 0.88);

  let translatedMotion = customMotionPromptNo;

  // Kall serverens /api/video (håndterer fal.ai Kling 2.6 Pro / LTX-Video + norsk oversettelse)
  let keyProblem: string | undefined;
  try {
    onStatus?.(
      engine === 'kling_fal'
        ? 'Genererer 5 sek AI-video med Kling 2.6 Pro (tar ca. 25–45 sek)...'
        : 'Genererer AI-video...'
    );
    const res = await fetch('/api/video', {
      method: 'POST',
      headers: await requestHeaders(),
      body: JSON.stringify({
        imageDataUrl: jpegDataUrl,
        motionPrompt: customMotionPromptNo,
        engine,
        falKey: apiKeys.falKey,
        hfToken: apiKeys.hfToken,
        accessPin: apiKeys.accessPin,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        ok?: boolean;
        videoUrl?: string;
        translatedMotionPrompt?: string;
        providerUsed?: string;
        keyProblem?: boolean;
        errorMessage?: string;
        costNok?: number;
      };
      if (data.translatedMotionPrompt) {
        translatedMotion = data.translatedMotionPrompt;
      }
      if (data.keyProblem) keyProblem = data.errorMessage || 'Nøkkelen kunne ikke brukes. Prøv igjen.';
      if (data.ok && data.videoUrl) {
        return {
          videoUrl: data.videoUrl,
          providerUsed: data.providerUsed || 'fal.ai AI Video',
          costNok: data.costNok || 0,
          extension: 'mp4',
        };
      }
    }
  } catch {
    // Gå videre til gratis nettleser-LTX eller Kino-motor
  }

  if (keyProblem) throw new UserError(keyProblem);

  // Prøv gratis LTX-Video ZeroGPU direkte fra brukerens nettleser
  if (engine === 'ltx_free' || !apiKeys.falKey.trim()) {
    try {
      onStatus?.('Kobler til gratis LTX-Video AI på HuggingFace ZeroGPU...');
      const freeAiUrl = await tryBrowserFreeLtxVideo(
        jpegDataUrl,
        translatedMotion,
        apiKeys.hfToken
      );
      return {
        videoUrl: freeAiUrl,
        providerUsed: 'LTX-Video AI · ZeroGPU (Gratis)',
        costNok: 0,
        extension: 'mp4',
      };
    } catch {
      onStatus?.(
        'Gratis ZeroGPU-videokø er full akkurat nå – rendrer med innebygd HD Kino-Kameramotor...'
      );
    }
  }

  // Garantert fallback: Studio Kino-Kameramotor slik at brukeren ALLTID får en ferdig video!
  const fallback = await renderBrowserCinemaVideo(
    sourceImageUrl,
    motionPresetId,
    atmosphere,
    5,
    onStatus
  );
  return {
    videoUrl: fallback.videoUrl,
    providerUsed: 'Studio Kino-Kameramotor HD (Gratis Fallback)',
    costNok: 0,
    extension: fallback.mimeExtension,
  };
}
