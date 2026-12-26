import assert from 'node:assert/strict';
import { test } from 'node:test';
import { executePhotoRestore } from '../server/photoRestore';
import { analyzePhoto, cleanPhoto, luminance, suggestSettings, type Pixels } from '../src/services/photoRestore/clean';
import { healSpot } from '../src/services/photoRestore/heal';
import { FULL_FRAME, isUsableFrame, straighten, type Corners } from '../src/services/photoRestore/straighten';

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
