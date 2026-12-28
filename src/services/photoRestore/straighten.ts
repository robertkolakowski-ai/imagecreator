import type { Pixels } from './clean';

/** Et punkt i bildet, som andel av bredde og høyde. */
export interface Point {
  x: number;
  y: number;
}

/** Øverst til venstre, øverst til høyre, nederst til høyre, nederst til venstre. */
export type Corners = [Point, Point, Point, Point];

export const FULL_FRAME: Corners = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

export const isFullFrame = (corners: Corners) =>
  corners.every((c, i) => Math.abs(c.x - FULL_FRAME[i].x) < 0.004 && Math.abs(c.y - FULL_FRAME[i].y) < 0.004);

/** Sant når hjørnene danner en vanlig firkant som ikke er brettet eller flat. */
export function isUsableFrame(corners: Corners): boolean {
  return corners.every((p, i) => {
    const next = corners[(i + 1) % 4];
    const after = corners[(i + 2) % 4];
    return (next.x - p.x) * (after.y - next.y) - (next.y - p.y) * (after.x - next.x) > 0.01;
  });
}

/** Størrelsen på det opprettede bildet, og hvor hvert punkt i det ligger i originalen (i piksler). */
export function straightFrame(width: number, height: number, corners: Corners) {
  if (isFullFrame(corners)) return { w: width, h: height, source: (x: number, y: number): Point => ({ x, y }) };
  const p = corners.map((c) => ({ x: c.x * (width - 1), y: c.y * (height - 1) }));
  const side = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const w = Math.max(16, Math.round((side(p[0], p[1]) + side(p[3], p[2])) / 2));
  const h = Math.max(16, Math.round((side(p[0], p[3]) + side(p[1], p[2])) / 2));

  // Projektiv avbildning fra enhetskvadratet til de fire hjørnene (Heckbert).
  const [a, b, c, d] = p;
  const dx1 = b.x - c.x;
  const dx2 = d.x - c.x;
  const dy1 = b.y - c.y;
  const dy2 = d.y - c.y;
  const sx = a.x - b.x + c.x - d.x;
  const sy = a.y - b.y + c.y - d.y;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const k = (dx1 * sy - sx * dy1) / det;
  const m = [b.x - a.x + g * b.x, d.x - a.x + k * d.x, a.x, b.y - a.y + g * b.y, d.y - a.y + k * d.y, a.y];
  const source = (x: number, y: number): Point => {
    const u = x / (w - 1);
    const v = y / (h - 1);
    const z = g * u + k * v + 1;
    return { x: (m[0] * u + m[1] * v + m[2]) / z, y: (m[3] * u + m[4] * v + m[5]) / z };
  };
  return { w, h, source };
}

/** Retter opp papiret til et rektangel (perspektiv og skjevhet). */
export function straighten(pixels: Pixels, corners: Corners): Pixels {
  if (isFullFrame(corners)) return pixels;
  const { data, width, height } = pixels;
  const { w, h, source } = straightFrame(width, height, corners);
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0, o = 0; y < h; y++) {
    for (let x = 0; x < w; x++, o += 4) {
      const p = source(x, y);
      const px = Math.min(width - 1, Math.max(0, p.x));
      const py = Math.min(height - 1, Math.max(0, p.y));
      const x0 = Math.min(width - 2, px | 0);
      const y0 = Math.min(height - 2, py | 0);
      const fx = px - x0;
      const fy = py - y0;
      const i = (y0 * width + x0) * 4;
      const below = i + width * 4;
      for (let ch = 0; ch < 3; ch++) {
        out[o + ch] =
          (data[i + ch] * (1 - fx) + data[i + 4 + ch] * fx) * (1 - fy) +
          (data[below + ch] * (1 - fx) + data[below + 4 + ch] * fx) * fy;
      }
      out[o + 3] = 255;
    }
  }
  return { data: out, width: w, height: h };
}
