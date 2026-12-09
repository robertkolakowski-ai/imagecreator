import { apiErrorFromResponse, isFinalApiError, safeParseJson } from './studioApiError';
import { Client } from '@gradio/client';
import { GenreId } from '@agents/types';
import { ProviderApiKeys } from '../types/studio';
import { runStudioImageSynthesis } from './imageEngine';

export type StudioBackdropId =
  | 'transparent'
  | 'pure_white'
  | 'linkedin_warm_gray'
  | 'nordic_navy'
  | 'scandi_sand';

export const STUDIO_BACKDROPS: Array<{
  id: StudioBackdropId;
  label: string;
  previewCss: string;
}> = [
  {
    id: 'transparent',
    label: 'Gjennomsiktig (PNG)',
    previewCss:
      'repeating-conic-gradient(#1f2433 0% 25%, #121520 0% 50%) 50% / 14px 14px',
  },
  {
    id: 'pure_white',
    label: 'Ren Hvit (Nettbutikk)',
    previewCss: 'linear-gradient(180deg, #FFFFFF 0%, #F4F5F7 100%)',
  },
  {
    id: 'linkedin_warm_gray',
    label: 'LinkedIn Studio Grå',
    previewCss: 'radial-gradient(circle at 50% 35%, #E5E7EB 0%, #9CA3AF 100%)',
  },
  {
    id: 'nordic_navy',
    label: 'Nordisk Executive Blå',
    previewCss: 'radial-gradient(circle at 50% 30%, #1E3A5F 0%, #0B1628 100%)',
  },
  {
    id: 'scandi_sand',
    label: 'Skandinavisk Varm Sand',
    previewCss: 'radial-gradient(circle at 50% 35%, #F3EDE2 0%, #D6C9B4 100%)',
  },
];

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Kunne ikke lese bilde i nettleseren'));
    img.src = src;
  });
}

async function ensureCompressedDataUrl(src: string, maxDim = 1280): Promise<string> {
  const img = await loadHtmlImage(src);
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(64, Math.round(img.naturalWidth * scale));
  const h = Math.max(64, Math.round(img.naturalHeight * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/png');
}

/**
 * 1-Klikks Bakgrunnsfjerner (BiRefNet v2 via server -> Gratis BiRefNet ZeroGPU direkte fra nettleser)
 */
export async function removeBackgroundSmart(
  sourceImageUrl: string,
  apiKeys: ProviderApiKeys
): Promise<{ transparentPngDataUrl: string; providerUsed: string; costOre: number }> {
  const dataUrl = await ensureCompressedDataUrl(sourceImageUrl, 1280);

  try {
    const res = await fetch('/api/remove-bg', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageDataUrl: dataUrl,
        falKey: apiKeys.falKey,
        hfToken: apiKeys.hfToken,
        accessPin: apiKeys.accessPin,
      }),
    });
    if (!res.ok) {
      const apiErr = apiErrorFromResponse(res, safeParseJson(await res.text()), '/api/remove-bg');
      if (isFinalApiError(apiErr)) throw apiErr;
    }
    if (res.ok) {
      const json = (await res.json()) as {
        ok?: boolean;
        transparentPngDataUrl?: string;
        providerUsed?: string;
        costOre?: number;
      };
      if (json.ok && json.transparentPngDataUrl) {
        return {
          transparentPngDataUrl: json.transparentPngDataUrl,
          providerUsed: json.providerUsed || 'BiRefNet AI',
          costOre: json.costOre || 0,
        };
      }
    }
  } catch (e) {
    if (isFinalApiError(e)) throw e;
    // Gå til direkte nettleser-utklipping
  }

  // Direkte fra brukerens nettleser-IP mot gratis BiRefNet ZeroGPU
  const validToken =
    apiKeys.hfToken && apiKeys.hfToken.trim().startsWith('hf_')
      ? (apiKeys.hfToken.trim() as `hf_${string}`)
      : undefined;

  const blobRes = await fetch(dataUrl);
  const imageBlob = await blobRes.blob();

  const client = await Client.connect(
    'not-lain/background-removal',
    validToken ? { token: validToken } : undefined
  );

  try {
    const result = await client.predict('/image', { image: imageBlob });
    const arr = result.data as unknown[];
    const first = Array.isArray(arr?.[0]) ? (arr[0] as unknown[])[0] : arr?.[0];

    if (typeof first === 'string' && first.startsWith('data:image/')) {
      return {
        transparentPngDataUrl: first,
        providerUsed: 'BiRefNet · ZeroGPU (Gratis)',
        costOre: 0,
      };
    }
    const fObj = first as { url?: string; data?: string } | undefined;
    if (fObj?.data && fObj.data.startsWith('data:image/')) {
      return {
        transparentPngDataUrl: fObj.data,
        providerUsed: 'BiRefNet · ZeroGPU (Gratis)',
        costOre: 0,
      };
    }
    if (fObj?.url) {
      const r = await fetch(fObj.url);
      const b = await r.blob();
      const pngUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(b);
      });
      return {
        transparentPngDataUrl: pngUrl,
        providerUsed: 'BiRefNet · ZeroGPU (Gratis)',
        costOre: 0,
      };
    }
    throw new Error('Mottok ikke utklippet PNG fra BiRefNet');
  } finally {
    try {
      client.close();
    } catch {
      // Ignorer
    }
  }
}

/**
 * Setter utklippet PNG (uten bakgrunn) inn på valgt profesjonell studiobakgrunn
 */
export async function compositeSubjectOnBackdrop(
  transparentPngUrl: string,
  backdropId: StudioBackdropId
): Promise<string> {
  if (backdropId === 'transparent') {
    return transparentPngUrl;
  }

  const fg = await loadHtmlImage(transparentPngUrl);
  const w = fg.naturalWidth;
  const h = fg.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (backdropId === 'pure_white') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
  } else if (backdropId === 'linkedin_warm_gray') {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.35, w * 0.05, w * 0.5, h * 0.5, w * 0.75);
    g.addColorStop(0, '#EAEEF3');
    g.addColorStop(1, '#9AA3B2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (backdropId === 'nordic_navy') {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.32, w * 0.05, w * 0.5, h * 0.5, w * 0.8);
    g.addColorStop(0, '#23426B');
    g.addColorStop(1, '#0B1526');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (backdropId === 'scandi_sand') {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.35, w * 0.05, w * 0.5, h * 0.5, w * 0.8);
    g.addColorStop(0, '#F5EFE6');
    g.addColorStop(1, '#D5C7B2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.drawImage(fg, 0, 0, w, h);
  return canvas.toDataURL('image/png');
}

/**
 * Analyserer hvor i bildet brukeren har malt med penselen slik at FLUX Kontext får presis romlig regi
 */
function describeMaskRegionEnglish(maskCanvas: HTMLCanvasElement): {
  hasPaint: boolean;
  spatialHintEn: string;
} {
  const w = maskCanvas.width;
  const h = maskCanvas.height;
  const ctx = maskCanvas.getContext('2d');
  if (!ctx) return { hasPaint: false, spatialHintEn: '' };

  const data = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  let count = 0;

  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const alpha = data[(y * w + x) * 4 + 3];
      if (alpha > 20) {
        count++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (count < 12) {
    return { hasPaint: false, spatialHintEn: '' };
  }

  const cx = (minX + maxX) / 2 / w;
  const cy = (minY + maxY) / 2 / h;
  const vert = cy < 0.36 ? 'upper' : cy > 0.66 ? 'lower' : 'middle';
  const horiz = cx < 0.36 ? 'left' : cx > 0.64 ? 'right' : 'center';

  return {
    hasPaint: true,
    spatialHintEn: `in the ${vert}-${horiz} area of the image`,
  };
}

/**
 * Smart Pensel-Redigering (Inpainting):
 * 1) Kjører FLUX.1 Kontext med romlig instruksjon for det malte området
 * 2) Blander det nye området inn i originalbildet gjennom en myk 22px fjærmaske
 *    slik at ALLE piksler utenfor penselstrøket ditt forblir 100 % identiske med originalen!
 */
export async function runFeatheredBrushInpaint(
  originalImageUrl: string,
  maskCanvas: HTMLCanvasElement,
  instructionNo: string,
  genre: GenreId,
  apiKeys: ProviderApiKeys,
  onStatus?: (msg: string) => void
): Promise<{
  compositedDataUrl: string;
  width: number;
  height: number;
  providerUsed: string;
  costNok: number;
}> {
  const { hasPaint, spatialHintEn } = describeMaskRegionEnglish(maskCanvas);
  if (!hasPaint) {
    throw new Error('Mal over området du vil endre med penselen først.');
  }

  onStatus?.('Klargjør originalbilde og penselmaske for FLUX Kontext...');
  const baseImg = await loadHtmlImage(originalImageUrl);
  const w = baseImg.naturalWidth;
  const h = baseImg.naturalHeight;

  const baseDataUrl = await ensureCompressedDataUrl(originalImageUrl, 1152);

  const enrichedPrompt = `${instructionNo.trim()} (${spatialHintEn}, keep the rest of the scene and person completely unchanged)`;

  onStatus?.('Genererer nytt innhold i det malte området med FLUX.1 Kontext...');
  const synth = await runStudioImageSynthesis(
    {
      prompt: enrichedPrompt,
      genre,
      qualityTier: apiKeys.falKey.trim() ? 'studio_hd' : 'free',
      aspectRatio: '1:1',
      lens: 'auto',
      lighting: 'auto',
      specialistModel: 'flux_kontext_edit',
      magicPrompt: true,
      creativity: 3.5,
      batchCount: 1,
      hasReferenceImage: true,
      referenceImageDataUrl: baseDataUrl,
    },
    apiKeys,
    (ev) => onStatus?.(ev.message)
  );

  onStatus?.('Smelter endringen sømløst sammen med originalbildet (piksel-lås utenfor pensel)...');
  const editedImg = await loadHtmlImage(synth.imageUrl);

  // Lag myk fjærmaske (22px blur) i full oppløsning
  const featherMask = document.createElement('canvas');
  featherMask.width = w;
  featherMask.height = h;
  const fCtx = featherMask.getContext('2d')!;
  const blurPx = Math.max(8, Math.round(Math.min(w, h) * 0.02));
  fCtx.filter = `blur(${blurPx}px)`;
  fCtx.drawImage(maskCanvas, 0, 0, w, h);
  fCtx.filter = 'none';

  // Isoler kun det redigerte området gjennom fjærmasken
  const patchCanvas = document.createElement('canvas');
  patchCanvas.width = w;
  patchCanvas.height = h;
  const pCtx = patchCanvas.getContext('2d')!;
  pCtx.drawImage(editedImg, 0, 0, w, h);
  pCtx.globalCompositeOperation = 'destination-in';
  pCtx.drawImage(featherMask, 0, 0, w, h);
  pCtx.globalCompositeOperation = 'source-over';

  // Tegn 100 % urørt originalbilde i bunn og legg det fjærmaskede feltet oppå!
  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const oCtx = outCanvas.getContext('2d')!;
  oCtx.drawImage(baseImg, 0, 0, w, h);
  oCtx.drawImage(patchCanvas, 0, 0, w, h);

  return {
    compositedDataUrl: outCanvas.toDataURL('image/png'),
    width: w,
    height: h,
    providerUsed: `${synth.providerUsed} + Fjærmasket Inpaint`,
    costNok: synth.actualCostNok,
  };
}
