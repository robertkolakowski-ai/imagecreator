import type { Pixels } from './clean';

/**
 * Fyller en flekk med den flekken i nærheten som passer best langs kanten.
 * Endrer pikslene i `pixels` direkte. Radius er i piksler.
 */
export function healSpot(pixels: Pixels, cx: number, cy: number, radius: number): boolean {
  const { data, width: w, height: h } = pixels;
  const r = Math.max(2, Math.round(radius));
  const outer = r + Math.max(2, Math.round(r * 0.35));
  const x0 = Math.round(cx);
  const y0 = Math.round(cy);
  const inside = (x: number, y: number, m: number) => x - m >= 0 && y - m >= 0 && x + m < w && y + m < h;

  // Punktene i ringen rundt flekken. De skal ligne på ringen rundt erstatningen.
  const ring: Array<[number, number]> = [];
  for (let dy = -outer; dy <= outer; dy++) {
    for (let dx = -outer; dx <= outer; dx++) {
      const d = Math.hypot(dx, dy);
      if (d > r && d <= outer && inside(x0 + dx, y0 + dy, 0)) ring.push([dx, dy]);
    }
  }
  if (ring.length < 8) return false;
  const stride = Math.max(1, Math.floor(ring.length / 90));

  let best: { x: number; y: number; score: number } | null = null;
  for (let distance = 2 * r + 2; distance <= 7 * r + 8; distance += Math.max(1, Math.round(r / 2))) {
    for (let turn = 0; turn < 24; turn++) {
      const x = Math.round(x0 + distance * Math.cos((turn * Math.PI) / 12));
      const y = Math.round(y0 + distance * Math.sin((turn * Math.PI) / 12));
      if (!inside(x, y, outer)) continue;
      let score = 0;
      for (let i = 0; i < ring.length; i += stride) {
        const [dx, dy] = ring[i];
        const a = ((y0 + dy) * w + x0 + dx) * 4;
        const b = ((y + dy) * w + x + dx) * 4;
        for (let c = 0; c < 3; c++) score += (data[a + c] - data[b + c]) ** 2;
      }
      if (!best || score < best.score) best = { x, y, score };
    }
  }
  if (!best) return false;

  // Forskjellen langs kanten jevnes inn over flekken, så lyset stemmer.
  const shift = [0, 0, 0];
  for (const [dx, dy] of ring) {
    const a = ((y0 + dy) * w + x0 + dx) * 4;
    const b = ((best.y + dy) * w + best.x + dx) * 4;
    for (let c = 0; c < 3; c++) shift[c] += (data[a + c] - data[b + c]) / ring.length;
  }
  for (let dy = -outer; dy <= outer; dy++) {
    for (let dx = -outer; dx <= outer; dx++) {
      if (!inside(x0 + dx, y0 + dy, 0)) continue;
      const d = Math.hypot(dx, dy);
      const mix = d <= r ? 1 : Math.max(0, 1 - (d - r) / (outer - r));
      if (mix === 0) continue;
      const a = ((y0 + dy) * w + x0 + dx) * 4;
      const b = ((best.y + dy) * w + best.x + dx) * 4;
      for (let c = 0; c < 3; c++) data[a + c] = data[a + c] * (1 - mix) + (data[b + c] + shift[c]) * mix;
    }
  }
  return true;
}
