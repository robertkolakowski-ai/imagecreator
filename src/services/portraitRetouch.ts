/**
 * Profesjonell Multi-Attributt Portrett-Hudretusj (YCbCr Bilateral + Skyggeløft + Øyeklarhet).
 * Utfører fysisk og presist det brukeren ber om på norsk:
 *  - wrinkleSmoothPct (0..100): Demper pannerynker, smilerynker og dype furer (3-skala kantbevarende filter)
 *  - underEyeBrightenPct (0..100): Lysner mørke ringer og trøtte poser under øynene
 *  - skinGlowWarmth (-40..+50): Gir frisk varm hudglød (+) eller demper rødflammet hud (-)
 *  - eyeClarityPct (0..100): Forsterker skarphet i øyne/iris/vipper uten å skjerpe hudlinjer
 */

export interface PortraitRetouchOptions {
  wrinkleSmoothPct: number;
  underEyeBrightenPct?: number;
  skinGlowWarmth?: number;
  eyeClarityPct?: number;
}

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
 * Myk hudtone-detektor i YCbCr-fargerom (returnerer 0.0 for klær/bakgrunn/pupiller og opptil 1.0 for hud).
 */
function computeSkinWeight(r: number, g: number, b: number): number {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  if (y < 28 || y > 248) return 0;

  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

  // Dekker både lys nordisk hud, varm olivenhud og dypere hudtoner
  const cbDist = Math.max(0, Math.abs(cb - 105) - 18) / 15;
  const crDist = Math.max(0, Math.abs(cr - 152) - 17) / 15;
  if (cbDist >= 1 || crDist >= 1) return 0;

  return (1 - cbDist) * (1 - crDist);
}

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

export async function applyPortraitSkinRetouch(
  sourceImageUrl: string,
  optionsOrPct: number | PortraitRetouchOptions
): Promise<string> {
  const opts: PortraitRetouchOptions =
    typeof optionsOrPct === 'number'
      ? { wrinkleSmoothPct: optionsOrPct }
      : optionsOrPct;

  const wrinklePct = Math.max(0, Math.min(100, opts.wrinkleSmoothPct || 0));
  const underEyePct = Math.max(0, Math.min(100, opts.underEyeBrightenPct || 0));
  const glowWarmth = Math.max(-40, Math.min(50, opts.skinGlowWarmth || 0));
  const eyeClarity = Math.max(0, Math.min(100, opts.eyeClarityPct || 0));

  if (
    wrinklePct <= 2 &&
    underEyePct <= 2 &&
    Math.abs(glowWarmth) <= 2 &&
    eyeClarity <= 2
  ) {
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

  // Kjør flerskala kantbevarende utjevning (3 pass ved sterk rynkedemping >= 68 %)
  const radius1 = Math.max(4, Math.round(Math.min(w, h) * 0.011));
  const radius2 = Math.max(8, Math.round(Math.min(w, h) * 0.022));
  const pass1 = runSeparableBilateralPass(orig, w, h, radius1, 32);
  let smoothBuf = runSeparableBilateralPass(pass1, w, h, radius2, 40);

  if (wrinklePct >= 68 || underEyePct >= 40) {
    const radius3 = Math.max(12, Math.round(Math.min(w, h) * 0.032));
    smoothBuf = runSeparableBilateralPass(smoothBuf, w, h, radius3, 46);
  }

  const strength = Math.min(0.96, (wrinklePct / 100) * 0.96);
  const underEyeStrength = underEyePct / 100;
  const clarityStrength = (eyeClarity / 100) * 0.55;

  for (let i = 0; i < orig.length; i += 4) {
    let r = orig[i];
    let g = orig[i + 1];
    let b = orig[i + 2];

    const skinW = computeSkinWeight(r, g, b);
    const sr = smoothBuf[i];
    const sg = smoothBuf[i + 1];
    const sb = smoothBuf[i + 2];

    if (skinW > 0.03) {
      const origLum = 0.299 * r + 0.587 * g + 0.114 * b;
      const smoothLum = 0.299 * sr + 0.587 * sg + 0.114 * sb;
      const lumDiff = smoothLum - origLum; // Positiv i mørke rynkesøkk og poser under øynene!

      // 1. Rynkedemping + ekstra løft i mørke rynkesøkk
      if (strength > 0) {
        const isWrinkleTrough = lumDiff > 2.0;
        const localBlend = Math.min(
          0.97,
          skinW * strength * (isWrinkleTrough ? 1.24 : 0.88)
        );
        const troughExtraLift =
          isWrinkleTrough && wrinklePct >= 65
            ? Math.min(14, lumDiff * 0.35 * strength * skinW)
            : 0;
        // 1 % mikro-hudkorn så ansiktet aldri ser ut som voks/plastikk
        const grain = (((i * 2654435761) >>> 24) / 255 - 0.5) * 2.0 * localBlend;

        r = r + (sr - r) * localBlend + troughExtraLift + grain;
        g = g + (sg - g) * localBlend + troughExtraLift + grain;
        b = b + (sb - b) * localBlend + troughExtraLift + grain;
      }

      // 2. Lysning av mørke ringer / poser under øynene (løfter kjølige skygger i hud)
      if (underEyeStrength > 0 && lumDiff > 1.5) {
        const lift = Math.min(18, lumDiff * 0.65 * underEyeStrength * skinW);
        r += lift * 1.06;
        g += lift * 1.0;
        b += lift * 0.88; // Demper blålig/lilla trøtthetsfarge under øynene
      }

      // 3. Frisk hudglød (+) eller demping av rødflammet hud (-)
      if (glowWarmth > 0) {
        const wFactor = (glowWarmth / 50) * skinW;
        r += 7.5 * wFactor;
        g += 3.2 * wFactor;
        b -= 3.5 * wFactor;
      } else if (glowWarmth < 0) {
        const coolFactor = (Math.abs(glowWarmth) / 40) * skinW;
        const rednessExcess = Math.max(0, r - (g * 0.65 + b * 0.35) - 18);
        r -= rednessExcess * 0.32 * coolFactor;
        g += rednessExcess * 0.08 * coolFactor;
      }
    } else if (clarityStrength > 0) {
      // 4. Øyeklarhet & detaljskarphet (KUN på ikke-hud: øyne, iris, vipper, bryn, krage!)
      const detailR = r - pass1[i];
      const detailG = g - pass1[i + 1];
      const detailB = b - pass1[i + 2];
      r += detailR * clarityStrength;
      g += detailG * clarityStrength;
      b += detailB * clarityStrength;
    }

    orig[i] = Math.min(255, Math.max(0, r));
    orig[i + 1] = Math.min(255, Math.max(0, g));
    orig[i + 2] = Math.min(255, Math.max(0, b));
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.93);
}
