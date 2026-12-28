import { boxBlur, luminance, solve, type Pixels } from './clean';

/**
 * Projektiv avbildning, radvis, med siste ledd lik 1. Koordinatene er normaliserte:
 * origo midt i bildet, og lengste side går fra -0,5 til 0,5.
 */
export type Homography = [number, number, number, number, number, number, number, number];

interface Level {
  y: Float32Array;
  w: number;
  h: number;
}

/** Så like må bildene være etter tilpasning for at vi tror det er samme papirbilde. */
const MIN_MATCH = 0.5;

function shrink(src: Level, side: number): Level {
  const scale = Math.min(1, side / Math.max(src.w, src.h));
  const w = Math.max(8, Math.round(src.w * scale));
  const h = Math.max(8, Math.round(src.h * scale));
  const blurred = boxBlur(src.y, src.w, src.h, Math.floor(0.5 / scale));
  const y = new Float32Array(w * h);
  for (let py = 0; py < h; py++) {
    const row = Math.min(src.h - 1, Math.floor(((py + 0.5) * src.h) / h)) * src.w;
    for (let px = 0; px < w; px++) y[py * w + px] = blurred[row + Math.min(src.w - 1, Math.floor(((px + 0.5) * src.w) / w))];
  }
  return { y, w, h };
}

/** Tar bort lys og kontrast, så bilder tatt i ulikt lys kan sammenlignes. */
function flatten({ y, w, h }: Level): Level {
  const r = Math.max(2, Math.round(Math.max(w, h) / 12));
  const mean = boxBlur(y, w, h, r);
  const diff = y.map((v, i) => v - mean[i]);
  const spread = boxBlur(diff.map((v) => v * v), w, h, r);
  return { y: diff.map((v, i) => Math.max(-2.5, Math.min(2.5, v / (Math.sqrt(spread[i]) + 4)))), w, h };
}

/** Går gjennom punktene i `a` og finner verdien samme sted i `b`. */
function eachMatch(
  a: Level,
  b: Level,
  m: Homography,
  visit: (va: number, vb: number, ib: number, u: number, v: number, x: number, y: number, z: number) => void
): number {
  const sa = Math.max(a.w, a.h);
  const sb = Math.max(b.w, b.h);
  let seen = 0;
  for (let py = 0; py < a.h; py++) {
    const v = (py + 0.5 - a.h / 2) / sa;
    for (let px = 0; px < a.w; px++) {
      const u = (px + 0.5 - a.w / 2) / sa;
      const z = m[6] * u + m[7] * v + 1;
      const x = (m[0] * u + m[1] * v + m[2]) / z;
      const y = (m[3] * u + m[4] * v + m[5]) / z;
      const bx = x * sb + b.w / 2 - 0.5;
      const by = y * sb + b.h / 2 - 0.5;
      const x0 = Math.floor(bx);
      const y0 = Math.floor(by);
      if (x0 < 1 || y0 < 1 || x0 >= b.w - 2 || y0 >= b.h - 2) continue;
      const fx = bx - x0;
      const fy = by - y0;
      const i = y0 * b.w + x0;
      const vb = (b.y[i] * (1 - fx) + b.y[i + 1] * fx) * (1 - fy) + (b.y[i + b.w] * (1 - fx) + b.y[i + b.w + 1] * fx) * fy;
      visit(a.y[py * a.w + px], vb, Math.round(by) * b.w + Math.round(bx), u, v, x, y, z);
      seen++;
    }
  }
  return seen / (a.w * a.h);
}

/** Korrelasjon mellom de delene som overlapper, fra -1 til 1. */
function similarity(a: Level, b: Level, m: Homography): number {
  let ab = 0;
  let aa = 0;
  let bb = 0;
  const overlap = eachMatch(a, b, m, (va, vb) => {
    ab += va * vb;
    aa += va * va;
    bb += vb * vb;
  });
  return overlap < 0.4 ? -1 : ab / Math.sqrt(aa * bb + 1e-6);
}

/** Prøver forskyvning, dreining og avstand på et lite bilde. */
function roughAlign(a: Level, b: Level): Homography[] {
  const found: Array<{ m: Homography; score: number }> = [];
  for (const scale of [0.7, 0.8, 0.9, 1, 1.12, 1.25, 1.42]) {
    for (let turn = -15; turn <= 15; turn += 5) {
      const c = Math.cos((turn * Math.PI) / 180) * scale;
      const s = Math.sin((turn * Math.PI) / 180) * scale;
      let best = { m: [1, 0, 0, 0, 1, 0, 0, 0] as Homography, score: -1 };
      for (let ty = -0.24; ty <= 0.241; ty += 0.03) {
        for (let tx = -0.24; tx <= 0.241; tx += 0.03) {
          const m: Homography = [c, -s, tx, s, c, ty, 0, 0];
          const score = similarity(a, b, m);
          if (score > best.score) best = { m, score };
        }
      }
      found.push(best);
    }
  }
  return found.sort((p, q) => q.score - p.score).slice(0, 4).map((f) => f.m);
}

/** Finjusterer til bildene ligger oppå hverandre (Gauss-Newton). Gjenskinn og andre avvik teller lite. */
function refine(a: Level, b: Level, start: Homography, rounds: number): Homography {
  const sb = Math.max(b.w, b.h);
  let m = start;
  let score = similarity(a, b, m);
  for (let round = 0; round < rounds; round++) {
    const ata = Array.from({ length: 8 }, () => new Array<number>(8).fill(0));
    const atb = new Array<number>(8).fill(0);
    const j = new Float64Array(8);
    eachMatch(a, b, m, (va, vb, ib, u, v, x, y, z) => {
      const gx = ((b.y[ib + 1] - b.y[ib - 1]) / 2) * sb;
      const gy = ((b.y[ib + b.w] - b.y[ib - b.w]) / 2) * sb;
      const error = va - vb;
      const weight = 1 / (1 + error * error * 2) ** 2;
      j[0] = (gx * u) / z;
      j[1] = (gx * v) / z;
      j[2] = gx / z;
      j[3] = (gy * u) / z;
      j[4] = (gy * v) / z;
      j[5] = gy / z;
      const pull = -(gx * x + gy * y) / z;
      j[6] = pull * u;
      j[7] = pull * v;
      for (let r = 0; r < 8; r++) {
        const wr = weight * j[r];
        atb[r] += wr * error;
        for (let c = r; c < 8; c++) ata[r][c] += wr * j[c];
      }
    });
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < r; c++) ata[r][c] = ata[c][r];
      ata[r][r] *= 1.001;
    }
    const step = solve(ata, atb);
    const next = m.map((v, i) => v + step[i]) as Homography;
    const nextScore = similarity(a, b, next);
    if (!(nextScore > score)) break;
    const small = nextScore - score < 1e-5;
    m = next;
    score = nextScore;
    if (small) break;
  }
  return m;
}

/** Finner hvor hvert punkt i `reference` ligger i `other`. Null når bildene ikke ser ut til å vise det samme. */
export function alignPhoto(reference: Pixels, other: Pixels): Homography | null {
  const a: Level = { y: luminance(reference), w: reference.width, h: reference.height };
  const b: Level = { y: luminance(other), w: other.width, h: other.height };
  const level = (side: number) => [flatten(shrink(a, side)), flatten(shrink(b, side))] as const;

  const [a48, b48] = level(48);
  const [a120, b120] = level(120);
  let best = { m: null as Homography | null, score: -1 };
  for (const start of roughAlign(a48, b48)) {
    const m = refine(a120, b120, refine(a48, b48, start, 15), 25);
    const score = similarity(a120, b120, m);
    if (score > best.score) best = { m, score };
  }
  if (!best.m) return null;
  let m = best.m;
  for (const side of [300, 600, 1000]) {
    const [la, lb] = level(side);
    m = refine(la, lb, m, 8);
    if (side === 300 && similarity(la, lb, m) < MIN_MATCH) return null;
  }
  return m;
}
