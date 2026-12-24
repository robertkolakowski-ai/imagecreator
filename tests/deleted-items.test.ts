import assert from 'node:assert/strict';
import test from 'node:test';
import { restoreDeletedItems } from '../src/services/deletedItems';
import type { StudioImageItem } from '../src/types/studio';

const item = (id: string) => ({ id }) as StudioImageItem;
const ids = (items: StudioImageItem[]) => items.map((i) => i.id).join('');

test('angre setter flere slettede bilder tilbake i opprinnelig rekkefølge', () => {
  // a, b, c, d: først slettes b (plass 1), så c (nå også plass 1)
  const restored = restoreDeletedItems(
    [item('a'), item('d')],
    [{ item: item('b'), index: 1 }, { item: item('c'), index: 1 }]
  );
  assert.equal(ids(restored), 'abcd');
});

test('angre lager ikke duplikat når bildet allerede er hentet inn igjen', () => {
  const restored = restoreDeletedItems([item('a')], [{ item: item('a'), index: 0 }]);
  assert.equal(ids(restored), 'a');
});
