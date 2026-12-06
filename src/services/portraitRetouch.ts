/**
 * Profesjonell Portrett-Hudretusj (Edge-Preserving Bilateral YCbCr Skin Smoother).
 * Demper pannerynker, smilerynker ved øynene og linjer under øynene i sanntid,
 * samtidig som øyne, øyenbryn, hår, lepper og dress/skjorte forblir 100 % sylskarpe!
 */

function loadHtmlImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Kunne ikke lese portrettbilde'));
    img.src = src;
  });
}

/**
 * Myk hudtone-detektor i YCbCr-fargerom (returnerer 0.0 for klær/bakgrunn/øyne og opptil 1.0 for hud).
 */
function computeSkinWeight(r: number, g: number, b: number): number {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  if (y < 32 || y > 246) return 0; // Unngå dype pupiller/hår og helt utbrente høylys

  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

  // Typisk menneskehud ligger rundt Cb [80..127], Cr [133..176]
  const cbDist = Math.max(0, Math.abs(cb - 104) - 16) / 14;
  const crDist = Math.max(0, Math.abs(cr - 153) - 15) / 14;
  if (cbDist >= 1 || crDist >= 1) return 0;

  return (1 - cbDist) * (1 - crDist);
}

/**
 * Rask separabel 2-pass kantbevarende bilateral utglatting (fanger både fine linjer og dypere rynker
 * uten å viske ut øyne, bryn eller ansiktskonturer).
 */
function runSeparableBilateralPass(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  radius: number,
  sigmaColor: number
): Uint8ClampedArray {
  const tmp = new Uint8ClampedArray(src.length);
  const out = new Uint8ClampedArray(src.length);
  const inv2SigmaColor2 = 1 / (2 * sigmaColor * sigmaColor);
  const inv2SigmaSpace2 = 1 / (2 * (radius * 0.65) * (radius * 0.65));

  const spatialLut = new Float32Array(radius * 2 + 1);
  for (let d = -radius; d <= radius; d++) {
    spatialLut[d + radius] = Math.exp(-(d * d) * inv2SigmaSpace2);
  }

  // Pass 1: Horisontal
  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const idx = (rowOff + x) * 4;
      const r0 = src[idx];
      const g0 = src[idx + 1];
      const b0 = src[idx + 2];

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumW = 0;

      const xMin = Math.max(0, x - radius);
      const xMax = Math.min(w - 1, x + radius);

      for (let nx = xMin; nx <= xMax; nx++) {
        const nIdx = (rowOff + nx) * 4;
        const dr = src[nIdx] - r0;
        const dg = src[nIdx + 1] - g0;
        const db = src[nIdx + 2] - b0;
        const colorDist2 = (dr * dr + dg * dg + db * db) * 0.3333;
        const wgt =
          spatialLut[nx - x + radius] * Math.exp(-colorDist2 * inv2SigmaColor2);
        sumR += src[nIdx] * wgt;
        sumG += src[nIdx + 1] * wgt;
        sumB += src[nIdx + 2] * wgt;
        sumW += wgt;
      }

      tmp[idx] = sumR / sumW;
      tmp[idx + 1] = sumG / sumW;
      tmp[idx + 2] = sumB / sumW;
      tmp[idx + 3] = src[idx + 3];
    }
  }

  // Pass 2: Vertikal
  for (let y = 0; y < h; y++) {
    const yMin = Math.max(0, y - radius);
    const yMax = Math.min(h - 1, y + radius);
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r0 = tmp[idx];
      const g0 = tmp[idx + 1];
      const b0 = tmp[idx + 2];

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumW = 0;

      for (let ny = yMin; ny <= yMax; ny++) {
        const nIdx = (ny * w + x) * 4;
        const dr = tmp[nIdx] - r0;
        const dg = tmp[nIdx + 1] - g0;
        const db = tmp[nIdx + 2] - b0;
        const colorDist2 = (dr * dr + dg * dg + db * db) * 0.3333;
        const wgt =
          spatialLut[ny - y + radius] * Math.exp(-colorDist2 * inv2SigmaColor2);
        sumR += tmp[nIdx] * wgt;
        sumG += tmp[nIdx + 1] * wgt;
        sumB += tmp[nIdx + 2] * wgt;
        sumW += wgt;
      }

      out[idx] = sumR / sumW;
      out[idx + 1] = sumG / sumW;
      out[idx + 2] = sumB / sumW;
      out[idx + 3] = tmp[idx + 3];
    }
  }

  return out;
}

/**
 * Utfører profesjonell rynkedemping og hudutjevning på et portrettbilde:
 * - wrinkleSmoothPct: 0..100 (0 = ingen endring, 65 = naturlig sterk rynkedemping, 90 = maksimal utglatting)
 */
export async function applyPortraitSkinRetouch(
  sourceImageUrl: string,
  wrinkleSmoothPct: number
): Promise<string> {
  if (wrinkleSmoothPct <= 2) {
    return sourceImageUrl;
  }

  const img = await loadHtmlImg(sourceImageUrl);
  const maxDim = 1088;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(64, Math.round(img.naturalWidth * scale));
  const h = Math.max(64, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const orig = imgData.data;

  // 2-trinns bilateral utjevning: fanger både fine linjer og dypere panne-/smilerynker
  const radius1 = Math.max(4, Math.round(Math.min(w, h) * 0.011));
  const radius2 = Math.max(7, Math.round(Math.min(w, h) * 0.02));
  const pass1 = runSeparableBilateralPass(orig, w, h, radius1, 30);
  const pass2 = runSeparableBilateralPass(pass1, w, h, radius2, 36);

  const strength = Math.min(0.94, (wrinkleSmoothPct / 100) * 0.94);

  for (let i = 0; i < orig.length; i += 4) {
    const r = orig[i];
    const g = orig[i + 1];
    const b = orig[i + 2];

    const skinW = computeSkinWeight(r, g, b);
    if (skinW <= 0.02) continue;

    const sr = pass2[i];
    const sg = pass2[i + 1];
    const sb = pass2[i + 2];

    // Særlig i mørke rynkesøkk (hvor originalpikselen er mørkere enn utjevnet hud rundt)
    // løfter vi skyggen i rynken litt ekstra slik at dype linjer jevnes ut uten å gjøre ansiktet flatt!
    const origLum = 0.299 * r + 0.587 * g + 0.114 * b;
    const smoothLum = 0.299 * sr + 0.587 * sg + 0.114 * sb;
    const isWrinkleTrough = smoothLum - origLum > 2.5;
    const localBlend = Math.min(
      0.96,
      skinW * strength * (isWrinkleTrough ? 1.18 : 0.86)
    );

    // Legg tilbake 1.2 % subtil organisk hudpore-mikrotekstur så huden aldri ser ut som plastikk
    const grain = (((i * 2654435761) >>> 24) / 255 - 0.5) * 2.2 * localBlend;

    orig[i] = Math.min(255, Math.max(0, r + (sr - r) * localBlend + grain));
    orig[i + 1] = Math.min(255, Math.max(0, g + (sg - g) * localBlend + grain));
    orig[i + 2] = Math.min(255, Math.max(0, b + (sb - b) * localBlend + grain));
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.93);
}
