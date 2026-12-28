/**
 * Rens av avfotograferte papirbilder. Ren matematikk på pikslene, uten AI:
 * ingenting tegnes på nytt, så ansikter blir ikke endret.
 */
export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface CleanSettings {
  /** Blanke prikker, mønster i papiret og korn, 0–100. */
  texture: number;
  /** Ujevnt lys over bildet, 0–100. */
  light: number;
  /** Falmede toner, 0–100. */
  contrast: number;
  /** Fjerner gulning og annet fargestikk helt. */
  blackAndWhite: boolean;
}

export interface PhotoAnalysis {
  /** Andel piksler som er små, lyse prikker. */
  speckle: number;
  blackAndWhite: boolean;
  /** Lys papirkant rundt motivet. Den viser hvordan lyset falt på bildet. */
  hasPaperBorder: boolean;
}

const BORDER = 0.07;
const SPECKLE_MIN = 10;

export function luminance({ data, width, height }: Pixels): Float32Array {
  const out = new Float32Array(width * height);
  for (let i = 0, p = 0; i < out.length; i++, p += 4) {
    out[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
  }
  return out;
}

/** Minste (sign = 1) eller største (sign = -1) verdi i et vindu, i én retning. */
function slidingExtreme(src: Float32Array, w: number, h: number, r: number, sign: 1 | -1, vertical: boolean) {
  const out = new Float32Array(src.length);
  const [lines, length, step, lineStep] = vertical ? [w, h, w, 1] : [h, w, 1, w];
  const queue = new Int32Array(length);
  for (let line = 0; line < lines; line++) {
    const base = line * lineStep;
    let head = 0;
    let tail = 0;
    for (let i = 0; i < length + r; i++) {
      if (i < length) {
        const value = src[base + i * step] * sign;
        while (tail > head && src[base + queue[tail - 1] * step] * sign >= value) tail--;
        queue[tail++] = i;
      }
      const center = i - r;
      if (center < 0) continue;
      while (queue[head] < center - r) head++;
      out[base + center * step] = src[base + queue[head] * step];
    }
  }
  return out;
}

/** Bildet uten lyse detaljer som er mindre enn vinduet. */
function opening(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const eroded = slidingExtreme(slidingExtreme(src, w, h, r, 1, false), w, h, r, 1, true);
  return slidingExtreme(slidingExtreme(eroded, w, h, r, -1, false), w, h, r, -1, true);
}

export function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  if (r < 1) return src;
  const pass = (input: Float32Array, vertical: boolean) => {
    const out = new Float32Array(input.length);
    const [lines, length, step, lineStep] = vertical ? [w, h, w, 1] : [h, w, 1, w];
    for (let line = 0; line < lines; line++) {
      const base = line * lineStep;
      let sum = 0;
      let count = 0;
      for (let i = 0; i < Math.min(r, length); i++) {
        sum += input[base + i * step];
        count++;
      }
      for (let i = 0; i < length; i++) {
        if (i + r < length) {
          sum += input[base + (i + r) * step];
          count++;
        }
        if (i - r - 1 >= 0) {
          sum -= input[base + (i - r - 1) * step];
          count--;
        }
        out[base + i * step] = sum / count;
      }
    }
    return out;
  };
  return pass(pass(src, false), true);
}

function median3(src: Float32Array, w: number, h: number): Float32Array {
  const out = Float32Array.from(src);
  const v = new Float32Array(9);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      let n = 0;
      for (let dy = -w; dy <= w; dy += w) {
        for (let dx = -1; dx <= 1; dx++) {
          const value = src[i + dy + dx];
          let k = n++;
          while (k > 0 && v[k - 1] > value) {
            v[k] = v[k - 1];
            k--;
          }
          v[k] = value;
        }
      }
      out[i] = v[4];
    }
  }
  return out;
}

/** Demper korn ved å blande like flekker i nærheten (non-local means). Kanter beholdes. */
function denoise(src: Float32Array, w: number, h: number, strength: number, search = 4): Float32Array {
  const sum = Float32Array.from(src);
  const weights = new Float32Array(src.length).fill(1);
  const diff = new Float32Array(src.length);
  const limit = 1 / (strength * strength);
  for (let dy = 0; dy <= search; dy++) {
    for (let dx = dy === 0 ? 1 : -search; dx <= search; dx++) {
      const offset = dy * w + dx;
      const x0 = Math.max(0, -dx);
      const x1 = Math.min(w, w - dx);
      diff.fill(0);
      for (let y = 0; y < h - dy; y++) {
        for (let i = y * w + x0, end = y * w + x1; i < end; i++) {
          const d = src[i] - src[i + offset];
          diff[i] = d * d;
        }
      }
      const distance = boxBlur(diff, w, h, 2);
      for (let y = 0; y < h - dy; y++) {
        for (let i = y * w + x0, end = y * w + x1; i < end; i++) {
          const closeness = 1 - distance[i] * limit;
          if (closeness <= 0) continue;
          const weight = closeness * closeness;
          sum[i] += src[i + offset] * weight;
          weights[i] += weight;
          sum[i + offset] += src[i] * weight;
          weights[i + offset] += weight;
        }
      }
    }
  }
  for (let i = 0; i < sum.length; i++) sum[i] /= weights[i];
  return sum;
}

function percentile(values: Float32Array, share: number): number {
  const bins = new Uint32Array(256);
  for (let i = 0; i < values.length; i++) bins[Math.max(0, Math.min(255, values[i] | 0))]++;
  let left = share * values.length;
  for (let b = 0; b < 256; b++) {
    left -= bins[b];
    if (left <= 0) return b;
  }
  return 255;
}

interface BorderSample {
  x: number;
  y: number;
  value: number;
  side: number;
}

function sampleBorder(y: Float32Array, w: number, h: number): BorderSample[] {
  const samples: BorderSample[] = [];
  const step = Math.max(2, Math.round(Math.max(w, h) / 260));
  for (let py = step; py < h - step; py += step) {
    for (let px = step; px < w - step; px += step) {
      const edges = [px / w, 1 - px / w, py / h, 1 - py / h];
      const nearest = Math.min(...edges);
      if (nearest > BORDER) continue;
      samples.push({ x: px / w - 0.5, y: py / h - 0.5, value: y[py * w + px], side: edges.indexOf(nearest) });
    }
  }
  return samples;
}

export function analyzePhoto(pixels: Pixels): PhotoAnalysis {
  const { data, width: w, height: h } = pixels;
  const y = luminance(pixels);
  const open = opening(y, w, h, textureRadius(w, h));
  let speckles = 0;
  for (let i = 0; i < y.length; i++) if (y[i] - open[i] > SPECKLE_MIN) speckles++;

  // Svart-hvitt på gulnet papir har samme fargetone overalt.
  let n = 0;
  let sumA = 0;
  let sumB = 0;
  let sumAA = 0;
  let sumBB = 0;
  for (let i = 0, p = 0; i < y.length; i += 7, p = i * 4) {
    if (y[i] < 40) continue;
    const a = (data[p] - y[i]) / y[i];
    const b = (data[p + 2] - y[i]) / y[i];
    n++;
    sumA += a;
    sumB += b;
    sumAA += a * a;
    sumBB += b * b;
  }
  const spread = n ? Math.sqrt(Math.max(0, sumAA / n - (sumA / n) ** 2 + sumBB / n - (sumB / n) ** 2)) : 0;

  const border = sampleBorder(y, w, h);
  const paper = percentile(Float32Array.from(border, (s) => s.value), 0.75);
  const brightShare = [0, 1, 2, 3].map((side) => {
    const own = border.filter((s) => s.side === side);
    return own.filter((s) => s.value > paper * 0.55).length / Math.max(1, own.length);
  });
  return {
    speckle: speckles / y.length,
    blackAndWhite: spread < 0.12,
    hasPaperBorder: paper > 100 && Math.min(...brightShare) > 0.5,
  };
}

function textureRadius(w: number, h: number, texture = 60): number {
  return Math.max(1, Math.round((Math.max(w, h) / 1000) * (texture > 75 ? 1.5 : 1)));
}

/** Startverdiene, valgt ut fra bildet. */
export function suggestSettings(analysis: PhotoAnalysis): CleanSettings {
  return {
    texture: analysis.speckle > 0.12 ? 60 : analysis.speckle > 0.04 ? 30 : 15,
    light: analysis.hasPaperBorder ? 100 : 0,
    contrast: analysis.hasPaperBorder || analysis.blackAndWhite ? 75 : 50,
    blackAndWhite: analysis.blackAndWhite,
  };
}

/** Løser et lite likningssett (Gauss med pivotering). */
export function solve(matrix: number[][], rhs: number[]): number[] {
  const n = rhs.length;
  const m = matrix.map((row, i) => [...row, rhs[i]]);
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[pivot][c])) pivot = r;
    [m[c], m[pivot]] = [m[pivot], m[c]];
    if (Math.abs(m[c][c]) < 1e-9) return [rhs[0], ...new Array<number>(n - 1).fill(0)];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = m[r][c] / m[c][c];
      for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k];
    }
  }
  return m.map((row, i) => row[n] / row[i]);
}

const terms = (x: number, y: number) => [1, x, y, x * x, y * y, x * y];

/** Lysstyrken papiret har rundt motivet, som en jevn flate over hele bildet. */
function paperLight(y: Float32Array, w: number, h: number): Float32Array {
  let samples = sampleBorder(y, w, h);
  const paper = percentile(Float32Array.from(samples, (s) => s.value), 0.6);
  samples = samples.filter((s) => s.value > paper * 0.55);
  let coef = [paper, 0, 0, 0, 0, 0];
  for (let round = 0; round < 5; round++) {
    const a = Array.from({ length: 6 }, () => new Array<number>(6).fill(0));
    const b = new Array<number>(6).fill(0);
    for (const s of samples) {
      const at = terms(s.x, s.y);
      for (let i = 0; i < 6; i++) {
        b[i] += at[i] * s.value;
        for (let j = 0; j < 6; j++) a[i][j] += at[i] * at[j];
      }
    }
    coef = solve(a, b);
    const next = samples.filter((s) => s.value > terms(s.x, s.y).reduce((v, t, i) => v + t * coef[i], 0) - 20);
    if (next.length < 60) break;
    samples = next;
  }
  const out = new Float32Array(w * h);
  for (let py = 0, i = 0; py < h; py++) {
    const ty = py / h - 0.5;
    const c0 = coef[0] + coef[2] * ty + coef[4] * ty * ty;
    const c1 = coef[1] + coef[5] * ty;
    for (let px = 0; px < w; px++, i++) {
      const tx = px / w - 0.5;
      out[i] = Math.max(paper * 0.45, c0 + c1 * tx + coef[3] * tx * tx);
    }
  }
  return out;
}

/**
 * Skygge langs kanten av papiret: mørkest ytterst, og borte et stykke inn.
 * Gir hvor mye hvert punkt skal lysnes. Der motivet går helt ut, røres ingenting.
 */
function edgeGain(y: Float32Array, w: number, h: number, paper: number): Float32Array {
  const gain = new Float32Array(w * h).fill(1);
  const depth = Math.round(Math.min(w, h) * 0.04);
  if (depth < 4) return gain;
  for (let side = 0; side < 4; side++) {
    const vertical = side < 2;
    const along = vertical ? h : w;
    const at = (d: number, k: number) => {
      const inward = side % 2 === 0 ? d : (vertical ? w : h) - 1 - d;
      return vertical ? k * w + inward : inward * w + k;
    };
    const segments = 12;
    const curves = Array.from({ length: segments }, (_, s) => {
      const from = Math.floor((s * along) / segments);
      const to = Math.floor(((s + 1) * along) / segments);
      const step = Math.max(1, Math.floor((to - from) / 60));
      const line = Float32Array.from({ length: depth }, (_, d) => {
        const values: number[] = [];
        for (let k = from; k < to; k += step) values.push(y[at(d, k)]);
        return values.sort((a, b) => a - b)[Math.floor(values.length * 0.7)];
      });
      const peak = line.reduce((best, v, d) => (v > line[best] ? d : best), 0);
      const curve = new Float32Array(depth).fill(1);
      if (line[peak] < paper * 0.75) return curve;
      let last = 1;
      for (let d = peak; d >= 0; d--) {
        last = Math.min(2.2, Math.max(last, line[peak] / Math.max(1, line[d])));
        curve[d] = last;
      }
      return curve;
    });
    for (let k = 0; k < along; k++) {
      const s = Math.min(segments - 1, Math.max(0, ((k + 0.5) * segments) / along - 0.5));
      const s0 = Math.floor(s);
      const s1 = Math.min(segments - 1, s0 + 1);
      for (let d = 0; d < depth; d++) {
        const i = at(d, k);
        gain[i] = Math.max(gain[i], curves[s0][d] * (1 - (s - s0)) + curves[s1][d] * (s - s0));
      }
    }
  }
  return gain;
}

/** Uten papirkant: det brede lyset i selve bildet. Motivet har også lys og skygge, så dette brukes forsiktig. */
function broadLight(y: Float32Array, w: number, h: number): Float32Array {
  const r = Math.round(Math.max(w, h) / 8);
  return boxBlur(boxBlur(y, w, h, r), w, h, r);
}

export function cleanPhoto(pixels: Pixels, settings: CleanSettings, analysis = analyzePhoto(pixels)): Pixels {
  const { data, width: w, height: h } = pixels;
  const before = luminance(pixels);
  let y = before;

  if (settings.texture > 0) {
    const open = opening(y, w, h, textureRadius(w, h, settings.texture));
    // Hvor lys en prikk må være før den fjernes. Svakt valg tar bare de tydeligste.
    const limit = 40 - settings.texture * 0.5;
    y = Float32Array.from(y, (v, i) => (v - open[i] > Math.max(6, limit) ? open[i] : v));
    if (settings.texture >= 25) y = median3(y, w, h);
    if (settings.texture >= 50) y = boxBlur(y, w, h, 1);
    y = denoise(y, w, h, 2 + settings.texture * 0.06);
  }

  if (settings.light > 0) {
    const amount = settings.light / 100;
    const light = analysis.hasPaperBorder ? paperLight(y, w, h) : broadLight(y, w, h);
    const target = analysis.hasPaperBorder ? 246 : light.reduce((a, b) => a + b, 0) / light.length;
    const power = analysis.hasPaperBorder ? amount : amount * 0.6;
    y = y.map((v, i) => v * Math.pow(target / Math.max(12, light[i]), power));
    if (analysis.hasPaperBorder) {
      const edges = edgeGain(y, w, h, target);
      y = y.map((v, i) => v * Math.pow(edges[i], amount));
    }
  }

  if (settings.contrast > 0) {
    const amount = settings.contrast / 100;
    const black = percentile(y, 0.005) * amount;
    const white = 255 - (255 - Math.max(120, percentile(y, 0.99))) * amount;
    const range = Math.max(40, white - black);
    const soft = boxBlur(boxBlur(y, w, h, 2), w, h, 2);
    y = y.map((v, i) => ((v + (v - soft[i]) * 0.6 * amount - black) / range) * 255);
    // Litt mykere S-kurve, så mellomtonene får tilbake dybden.
    y = y.map((v) => {
      const t = Math.min(1, Math.max(0, v / 255));
      return v + (t * t * (3 - 2 * t) - t) * 255 * 0.45 * amount;
    });
  }

  const out = new Uint8ClampedArray(data.length);
  if (settings.blackAndWhite) {
    for (let i = 0, p = 0; i < y.length; i++, p += 4) {
      out[p] = out[p + 1] = out[p + 2] = y[i];
      out[p + 3] = 255;
    }
    return { data: out, width: w, height: h };
  }

  // Fargene følger lysstyrken. De glattes litt, fordi korn også gir fargestøy.
  const colorRadius = settings.texture >= 25 ? textureRadius(w, h, settings.texture) : 0;
  for (let c = 0; c < 3; c++) {
    let ratio = new Float32Array(y.length);
    for (let i = 0; i < ratio.length; i++) ratio[i] = (data[i * 4 + c] + 4) / (before[i] + 4);
    ratio = Float32Array.from(boxBlur(ratio, w, h, colorRadius));
    for (let i = 0; i < y.length; i++) out[i * 4 + c] = y[i] * ratio[i];
  }
  for (let p = 3; p < out.length; p += 4) out[p] = 255;
  return { data: out, width: w, height: h };
}
