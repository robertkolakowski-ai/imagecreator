import type { Homography } from './align';
import { boxBlur, luminance, type Pixels } from './clean';
import type { Point } from './straighten';

/** Et bilde som er lagt over det første. `covered` er 0 der bildet ikke dekker. */
export interface Layer {
  pixels: Pixels;
  covered: Uint8Array;
}

/** Tegner `other` slik at det ligger oppå det opprettede bildet. `toReference` gir punktet i det første bildet. */
export function layerOver(
  reference: Pixels,
  other: Pixels,
  match: Homography,
  width: number,
  height: number,
  toReference: (x: number, y: number) => Point
): Layer {
  const { data, width: w, height: h } = other;
  const sa = Math.max(reference.width, reference.height);
  const sb = Math.max(w, h);
  const out = new Uint8ClampedArray(width * height * 4);
  const covered = new Uint8Array(width * height);
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      const p = toReference(x, y);
      const u = (p.x + 0.5 - reference.width / 2) / sa;
      const v = (p.y + 0.5 - reference.height / 2) / sa;
      const z = match[6] * u + match[7] * v + 1;
      const bx = ((match[0] * u + match[1] * v + match[2]) / z) * sb + w / 2 - 0.5;
      const by = ((match[3] * u + match[4] * v + match[5]) / z) * sb + h / 2 - 0.5;
      const x0 = Math.floor(bx);
      const y0 = Math.floor(by);
      if (x0 < 0 || y0 < 0 || x0 >= w - 1 || y0 >= h - 1) continue;
      const fx = bx - x0;
      const fy = by - y0;
      const a = (y0 * w + x0) * 4;
      const below = a + w * 4;
      for (let c = 0; c < 3; c++) {
        out[i * 4 + c] =
          (data[a + c] * (1 - fx) + data[a + 4 + c] * fx) * (1 - fy) + (data[below + c] * (1 - fx) + data[below + 4 + c] * fx) * fy;
      }
      out[i * 4 + 3] = 255;
      covered[i] = 1;
    }
  }
  return { pixels: { data: out, width, height }, covered };
}

/** Så mye lysere enn det mørkeste kan et bilde være før det regnes som gjenskinn. */
const GLARE_SOFTNESS = 7;
/** Det første bildet foretrekkes når de er like gode, så resultatet holder seg skarpt. */
const REFERENCE_BONUS = 5;

/** Setter sammen de delene som er uten gjenskinn. Gjenskinn gjør alltid et sted lysere, aldri mørkere. */
export function mergeLayers(base: Pixels, layers: Layer[]): Pixels {
  if (layers.length === 0) return base;
  const { width: w, height: h } = base;
  const baseY = luminance(base);
  const all: Layer[] = [{ pixels: base, covered: new Uint8Array(w * h).fill(1) }, ...layers];

  // Bildene kan være ulikt eksponert. Medianen av forholdet påvirkes lite av gjenskinn.
  const lights = all.map(({ pixels, covered }, n) => {
    const y = n === 0 ? baseY : luminance(pixels);
    if (n === 0) return { y, gain: 1 };
    const ratios: number[] = [];
    for (let i = 0; i < y.length; i += 97) if (covered[i] && y[i] > 20 && baseY[i] > 20) ratios.push(baseY[i] / y[i]);
    ratios.sort((p, q) => p - q);
    return { y, gain: ratios[ratios.length >> 1] ?? 1 };
  });

  const small = Math.max(1, Math.round(Math.max(w, h) / 900));
  const levels = lights.map(({ y, gain }, n) =>
    boxBlur(y.map((v, i) => (all[n].covered[i] ? v * gain : 255)), w, h, small).map((v) => (n === 0 ? v - REFERENCE_BONUS : v))
  );
  const darkest = levels[0].map((_, i) => Math.min(...levels.map((l) => l[i])));
  const weights = levels.map((level, n) =>
    boxBlur(level.map((v, i) => (all[n].covered[i] ? Math.exp(-(v - darkest[i]) / GLARE_SOFTNESS) : 0)), w, h, small)
  );

  const out = new Uint8ClampedArray(w * h * 4);
  for (let i = 0, p = 0; i < w * h; i++, p += 4) {
    let sum = 0;
    let r = 0;
    let g = 0;
    let b = 0;
    for (let n = 0; n < all.length; n++) {
      if (!all[n].covered[i]) continue;
      const weight = weights[n][i] + 1e-6;
      const scaled = weight * lights[n].gain;
      const { data } = all[n].pixels;
      sum += weight;
      r += data[p] * scaled;
      g += data[p + 1] * scaled;
      b += data[p + 2] * scaled;
    }
    out[p] = r / sum;
    out[p + 1] = g / sum;
    out[p + 2] = b / sum;
    out[p + 3] = 255;
  }
  return { data: out, width: w, height: h };
}
