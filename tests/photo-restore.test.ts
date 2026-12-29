import assert from 'node:assert/strict';
import { test } from 'node:test';
import { executePhotoRestore } from '../server/photoRestore';
import { analyzePhoto, cleanPhoto, luminance, suggestSettings, type Pixels } from '../src/services/photoRestore/clean';
import { alignPhoto } from '../src/services/photoRestore/align';
import { layerOver, mergeLayers } from '../src/services/photoRestore/merge';
import { RESTORE_PROMPTS } from '../src/services/photoRestore/prompts';
import { healSpot } from '../src/services/photoRestore/heal';
import { FULL_FRAME, isUsableFrame, straightFrame, straighten, type Corners } from '../src/services/photoRestore/straighten';

function paint(width: number, height: number, color: (x: number, y: number) => [number, number, number]): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) data.set([...color(x, y), 255], (y * width + x) * 4);
  }
  return { data, width, height };
}
const at = (p: Pixels, x: number, y: number) => p.data[(y * p.width + x) * 4];

/** Gulnet papir med mørkt motiv, lys som faller av mot høyre, og blanke prikker. */
const oldPhoto = paint(300, 300, (x, y) => {
  const inside = x > 60 && x < 240 && y > 60 && y < 240;
  const light = 1 - x / 700;
  const v = x % 6 === 0 && y % 6 === 0 ? 255 : (inside ? 80 : 210) * light;
  return [v, v * 0.95, v * 0.82];
});

test('rens fjerner prikker, jevner ut lyset og fjerner gulning', () => {
  const analysis = analyzePhoto(oldPhoto);
  assert.equal(analysis.hasPaperBorder, true);
  assert.equal(analysis.blackAndWhite, true);
  const out = cleanPhoto(oldPhoto, suggestSettings(analysis), analysis);
  assert.ok(at(out, 150, 150) < 130, 'prikken i det mørke er borte');
  assert.ok(Math.abs(at(out, 20, 150) - at(out, 280, 150)) < 12, 'papiret er like lyst på begge sider');
  const i = (150 * 300 + 20) * 4;
  assert.equal(out.data[i], out.data[i + 2]);
});

test('uten innstillinger blir bildet stående', () => {
  const photo = paint(64, 64, (x, y) => [x * 3, y * 3, 90]);
  const out = cleanPhoto(photo, { texture: 0, light: 0, contrast: 0, blackAndWhite: false });
  const a = luminance(photo);
  const b = luminance(out);
  assert.ok(a.every((v, i) => Math.abs(v - b[i]) < 2));
});

test('oppretting henter ut papiret mellom hjørnene', () => {
  const photo = paint(200, 200, (x, y) => (x >= 50 && x < 150 && y >= 20 && y < 180 ? [200, 200, 200] : [10, 10, 10]));
  const corners: Corners = [
    { x: 0.26, y: 0.11 },
    { x: 0.74, y: 0.11 },
    { x: 0.74, y: 0.89 },
    { x: 0.26, y: 0.89 },
  ];
  const out = straighten(photo, corners);
  assert.ok(out.height > out.width);
  assert.ok(luminance(out).every((v) => v > 190));
  assert.equal(straighten(photo, FULL_FRAME), photo);
  assert.equal(isUsableFrame([corners[2], corners[1], corners[0], corners[3]]), false);
});

/** Et motiv med nok former til at to bilder av det kan legges oppå hverandre. */
const motif = (x: number, y: number) =>
  120 + 40 * Math.sin(x / 13 + Math.sin(y / 31) * 2) + 40 * Math.cos(y / 17 + Math.sin(x / 23) * 2) + 12 * Math.sin(x / 2.7 + y / 5) * Math.cos(y / 3.1);
const grey = (v: number): [number, number, number] => [v, v, v];
const glare = (x: number, y: number, cx: number, cy: number) => 170 * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / 900);

test('to bilder med gjenskinn på ulike steder blir ett uten gjenskinn', () => {
  const w = 360;
  const h = 300;
  const first = paint(w, h, (x, y) => grey(motif(x, y) + glare(x, y, 90, 90)));
  // Tatt litt fra siden, nærmere, dreid og mørkere.
  const other = paint(w, h, (x, y) => {
    const z = 1 + 0.00025 * (x - 180);
    const u = 180 + (0.93 * (x - 180) + 0.09 * (y - 150) + 14) / z;
    const v = 150 + (-0.09 * (x - 180) + 0.93 * (y - 150) - 9) / z;
    return grey(0.85 * (motif(u, v) + glare(u, v, 260, 210)));
  });
  const match = alignPhoto(first, other);
  assert.ok(match);
  const { source } = straightFrame(w, h, FULL_FRAME);
  const out = mergeLayers(first, [layerOver(first, other, match, w, h, source)]);
  let worst = 0;
  for (let y = 40; y < h - 40; y += 5) for (let x = 40; x < w - 40; x += 5) worst = Math.max(worst, Math.abs(at(out, x, y) - motif(x, y)));
  assert.ok(worst < 25, `største avvik er ${worst}`);
});

test('et bilde av noe annet legges ikke oppå', () => {
  const first = paint(300, 260, (x, y) => grey(motif(x, y)));
  const other = paint(300, 260, (x, y) => grey(((Math.floor(x / 37) + Math.floor(y / 29)) % 2) * 120 + 60 + 20 * Math.sin(x * y)));
  assert.equal(alignPhoto(first, other), null);
});

test('skygge langs kanten av papiret fjernes', () => {
  const photo = paint(400, 400, (x, y) => {
    const inside = x > 60 && x < 340 && y > 60 && y < 340;
    return grey((inside ? 90 : 215) * (x < 10 ? 0.6 + x / 25 : 1));
  });
  const analysis = analyzePhoto(photo);
  const out = cleanPhoto(photo, { texture: 0, light: 100, contrast: 0, blackAndWhite: true }, analysis);
  assert.ok(at(out, 2, 200) > at(out, 30, 200) - 15, `${at(out, 2, 200)} mot ${at(out, 30, 200)}`);
  assert.ok(at(out, 200, 200) < 130);
});

test('flekkpenselen fyller med det som er rundt', () => {
  const photo = paint(120, 120, (x, y) => (Math.hypot(x - 60, y - 60) < 5 ? [20, 20, 20] : [100 + x / 2, 100 + x / 2, 100]));
  assert.equal(healSpot(photo, 60, 60, 8), true);
  assert.ok(Math.abs(at(photo, 60, 60) - 130) < 10);
});

test('AI-reparasjon uten nøkkel går til gratistjenestene, og ukjente valg avvises', async () => {
  const saved = process.env.FAL_KEY;
  delete process.env.FAL_KEY;
  try {
    const imageDataUrl = 'data:image/jpeg;base64,AA==';
    assert.deepEqual(await executePhotoRestore({ imageDataUrl, task: 'repair', seed: 1 }), { ok: false, useFreeModels: true });
    const unknown = await executePhotoRestore({ imageDataUrl, task: 'toString' as 'repair', seed: 1 });
    assert.equal(unknown.useFreeModels, undefined);
  } finally {
    if (saved !== undefined) process.env.FAL_KEY = saved;
  }
});

test('restaurering bruker modellen som er valgt, og aldri nøkkelen når gratis er valgt', async () => {
  const imageDataUrl = 'data:image/jpeg;base64,AAAA';
  const realFetch = globalThis.fetch;
  const savedKey = process.env.FAL_KEY;
  delete process.env.FAL_KEY;
  const urls: string[] = [];
  globalThis.fetch = (async (url: string | URL | Request) => {
    urls.push(String(url));
    return String(url).startsWith('https://fal.run/')
      ? Response.json({ images: [{ url: 'https://cdn.test/a.jpg' }] })
      : new Response('nei', { status: 500 });
  }) as typeof fetch;
  try {
    const base = { imageDataUrl, task: 'repair' as const, seed: 1, falKey: 'test-key' };
    assert.deepEqual(await executePhotoRestore({ ...base, imageModel: 'flux_free' }), { ok: false, useFreeModels: true });
    assert.equal(urls.length, 0);
    assert.equal((await executePhotoRestore({ ...base, imageModel: 'kontext' })).ok, true);
    assert.equal(urls[0], 'https://fal.run/fal-ai/flux-pro/kontext');
    const noKey = await executePhotoRestore({ ...base, falKey: '', imageModel: 'flux3' });
    assert.match(noKey.errorMessage ?? '', /nøkkel fra fal/);
    const cannotEdit = await executePhotoRestore({ ...base, imageModel: 'ideogram' });
    assert.match(cannotEdit.errorMessage ?? '', /kan ikke endre bilder/);
  } finally {
    globalThis.fetch = realFetch;
    if (savedKey !== undefined) process.env.FAL_KEY = savedKey;
  }
});

test('fargelegging gjelder hele bildet, ikke bare personene', () => {
  assert.match(RESTORE_PROMPTS.colorize, /whole picture from edge to edge, not only the people/);
  assert.match(RESTORE_PROMPTS.colorize, /Change only the color/);
});

test('reparasjon tar også gjenskinn og svake originaler, uten å finne på ansikter', () => {
  assert.match(RESTORE_PROMPTS.repair, /glare/);
  assert.match(RESTORE_PROMPTS.repair, /small, blurry or grainy/);
  assert.match(RESTORE_PROMPTS.repair, /instead of inventing features/);
});
