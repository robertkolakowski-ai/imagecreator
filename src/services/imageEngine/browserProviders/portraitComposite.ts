import { Client } from '@gradio/client';
import { StudioGraphExecutionResult } from '@agents/types';
import { loadImgElement } from '../utils';
import { extractGradioFirstImageDataUrl } from './gradioEdit';
import { applyPortraitSkinRetouch } from '../../portraitRetouch';
import { browserDirectGradioFlux } from './gradioFlux';

/**
 * Garantert Gratis Studio-Portrett-Fallback når alle anonyme ZeroGPU bilde-til-bilde-køer er fulle:
 * 1) Klipper ut personen rent med BiRefNet (not-lain/background-removal)
 * 2) Genererer en skreddersydd 85mm f/1.4 studiobakgrunn som matcher bransjestilen med FLUX
 * 3) Setter ditt 100 % ekte ansikt/portrett inn i studiomiljøet med Profoto-lyskalibrering!
 */
export async function browserStudioPortraitBackdropComposite(
  trace: StudioGraphExecutionResult,
  referenceImageDataUrl: string,
  hfToken?: string
): Promise<string> {
  const validToken =
    hfToken && hfToken.trim().startsWith('hf_') ? (hfToken.trim() as `hf_${string}`) : undefined;

  const rd = trace.parsedIntent?.retouchDirectives;
  const fallbackWrinkle =
    /wrinkle|rynke|rejuvenated|smooth.*skin|crow.?s\s+feet|forehead\s+lines|under-eye/i.test(
      trace.masterPrompt
    )
      ? 78
      : 0;

  const preparedPortraitUrl = await applyPortraitSkinRetouch(referenceImageDataUrl, {
    wrinkleSmoothPct: Math.max(rd?.wrinkleSmoothPct || 0, fallbackWrinkle),
    underEyeBrightenPct: rd?.underEyeBrightenPct || 0,
    skinGlowWarmth: rd?.skinGlowWarmth || 0,
    eyeClarityPct: rd?.eyeClarityPct || 0,
  });

  // Hvis brukeren eksplisitt ba om å BEHOLDE original bakgrunn, rør aldri bakgrunnen!
  if (rd?.keepOriginalBackground) {
    return preparedPortraitUrl;
  }

  const origImg = await loadImgElement(preparedPortraitUrl);
  const w = origImg.naturalWidth || 896;
  const h = origImg.naturalHeight || 1120;

  // 1. Klipp ut personen med BiRefNet
  let cutoutImg: HTMLImageElement = origImg;
  let hasCleanCutout = false;
  try {
    const imgRes = await fetch(preparedPortraitUrl);
    const blob = await imgRes.blob();
    const bgClient = await Client.connect(
      'not-lain/background-removal',
      validToken ? { token: validToken } : undefined
    );
    try {
      const bgRes = await bgClient.predict('/image', { image: blob });
      const pngUrl = await extractGradioFirstImageDataUrl(bgRes.data);
      cutoutImg = await loadImgElement(pngUrl);
      hasCleanCutout = true;
    } finally {
      try {
        bgClient.close();
      } catch {
        // Ignorer
      }
    }
  } catch {
    hasCleanCutout = false;
  }

  // 2. Lag matchende studiobakgrunn basert på valgt stil i prompten
  const lower = trace.masterPrompt.toLowerCase();
  const isOutdoor = /outdoor|waterfront|city|street|fjord|bjørvika/i.test(lower);
  const isWarmStudio = /studio|charcoal|gray|grey|executive|law/i.test(lower);

  let bgImg: HTMLImageElement | null = null;
  if (hasCleanCutout) {
    const bgPrompt = isWarmStudio
      ? 'Empty luxury executive portrait photography studio backdrop, soft warm slate grey gradient wall with subtle Profoto rim light glow, creamy 85mm f/1.4 bokeh, no people'
      : isOutdoor
        ? 'Blurred modern Scandinavian architectural waterfront plaza in soft daylight, creamy 85mm f/1.4 optical bokeh background, no people'
        : 'Blurred bright modern Scandinavian architectural office interior with warm oak wood slats and glass, soft natural window daylight, creamy 85mm f/1.4 bokeh background, no people';

    const bgTrace: StudioGraphExecutionResult = {
      ...trace,
      masterPrompt: bgPrompt,
      resolvedWidth: 896,
      resolvedHeight: 1120,
    };

    try {
      const bgDataUrl = await browserDirectGradioFlux(
        bgTrace,
        hfToken,
        'black-forest-labs/FLUX.1-schnell'
      );
      bgImg = await loadImgElement(bgDataUrl);
    } catch {
      bgImg = null;
    }
  }

  // 3. Sett sammen høyoppløselig studioportrett med Profoto lys- og toneharmoniering
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (hasCleanCutout && bgImg) {
    const coverScale = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight);
    const bw = bgImg.naturalWidth * coverScale;
    const bh = bgImg.naturalHeight * coverScale;
    ctx.filter = 'blur(4px) brightness(0.95)';
    ctx.drawImage(bgImg, (w - bw) / 2, (h - bh) / 2, bw, bh);
    ctx.filter = 'none';
  } else if (hasCleanCutout) {
    const grad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.34,
      w * 0.06,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.78
    );
    if (isWarmStudio) {
      grad.addColorStop(0, '#3B4252');
      grad.addColorStop(1, '#151923');
    } else {
      grad.addColorStop(0, '#2B4566');
      grad.addColorStop(1, '#0E1726');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtil studio-glød bak skuldre/hode for dybdeseparasjon
  if (hasCleanCutout) {
    const halo = ctx.createRadialGradient(w * 0.5, h * 0.38, w * 0.04, w * 0.5, h * 0.42, w * 0.52);
    halo.addColorStop(0, 'rgba(255, 248, 235, 0.16)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
  }

  // Tegn personen med balansert portrettlys & mikro-kontrast
  ctx.filter = 'brightness(1.04) contrast(1.06) saturate(1.03)';
  ctx.drawImage(cutoutImg, 0, 0, w, h);
  ctx.filter = 'none';

  // Myk profesjonell portrett-vignett
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.42,
    Math.min(w, h) * 0.32,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.78
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(6,9,16,0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  return canvas.toDataURL('image/jpeg', 0.93);
}
