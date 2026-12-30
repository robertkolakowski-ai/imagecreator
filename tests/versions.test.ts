import assert from 'node:assert/strict';
import test from 'node:test';
import { findRoots, groupVersions } from '../src/services/versions';
import type { StudioImageItem } from '../src/types/studio';

let minute = 0;
const item = (id: string, over: Partial<StudioImageItem> = {}) =>
  ({ id, imageUrl: `data:${id}`, genre: 'photorealism', createdAt: new Date(Date.UTC(2026, 11, 30, 12, minute++)).toISOString(), ...over }) as StudioImageItem;
const shape = (items: StudioImageItem[]) => groupVersions(items).map((g) => `${g.rootId}: ${g.versions.map((v) => v.id).join(' ')}`);

test('endringer samles under originalen, eldste først og sist endret øverst', () => {
  const a = item('upload-1');
  const b = item('gen-2');
  const a2 = item('gen-3', { rootId: 'upload-1' });
  const a3 = item('edit-4', { rootId: 'upload-1' });
  assert.deepEqual(shape([a3, a2, b, a]), ['upload-1: upload-1 gen-3 edit-4', 'gen-2: gen-2']);
});

test('eldre bilder uten rootId kjennes igjen på før-bildet, også i flere ledd', () => {
  const a = item('gen-1');
  const a2 = item('gen-2', { compareBeforeUrl: a.imageUrl });
  const a3 = item('edit-3', { compareBeforeUrl: a2.imageUrl });
  const other = item('gen-4', { compareBeforeUrl: 'data:ikke-i-biblioteket' });
  assert.deepEqual(shape([other, a3, a2, a]), ['gen-4: gen-4', 'gen-1: gen-1 gen-2 edit-3']);
});

test('versjonene holder sammen når originalen er slettet', () => {
  const a2 = item('gen-2', { rootId: 'upload-1' });
  const a3 = item('gen-3', { rootId: 'upload-1' });
  assert.deepEqual(shape([a3, a2]), ['upload-1: gen-2 gen-3']);
});

test('utkast til profilbilde samles ikke, men en endring av et utkast gjør det', () => {
  const photo = item('upload-1');
  const p1 = item('gen-2', { isPortrait: true, compareBeforeUrl: photo.imageUrl });
  const p2 = item('gen-3', { isPortrait: true, compareBeforeUrl: photo.imageUrl });
  const edited = item('edit-4', { isPortrait: true, rootId: 'gen-3' });
  assert.deepEqual(shape([edited, p2, p1, photo]), ['gen-3: gen-3 edit-4', 'gen-2: gen-2', 'upload-1: upload-1']);
});

test('bilder som peker på hverandre, gir ikke evig løkke', () => {
  const a = item('a', { compareBeforeUrl: 'data:b' });
  const b = item('b', { compareBeforeUrl: 'data:a' });
  assert.equal(findRoots([a, b]).size, 2);
  assert.equal(groupVersions([a, b]).flatMap((g) => g.versions).length, 2);
});
