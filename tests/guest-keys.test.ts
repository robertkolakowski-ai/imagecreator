import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasGuestKeysToMove, STORAGE_KEYS_KEY } from '../src/services/guestLibrary';
import { scopedName } from '../src/services/storageDb';

test('nøkler fra før innlogging oppdages bare når kontoen mangler egne', () => {
  const store = new Map<string, string>();
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k: string) => store.get(k) ?? null },
  });
  try {
    const own = scopedName(STORAGE_KEYS_KEY, 'u1');
    const empty = JSON.stringify({ falKey: '', hfToken: '', activeProvider: 'fal' });
    const filled = JSON.stringify({ falKey: 'id:secret', hfToken: '' });
    assert.equal(hasGuestKeysToMove('u1'), false);
    store.set(STORAGE_KEYS_KEY, empty);
    assert.equal(hasGuestKeysToMove('u1'), false);
    store.set(STORAGE_KEYS_KEY, filled);
    store.set(own, empty);
    assert.equal(hasGuestKeysToMove('u1'), true);
    store.set(own, filled);
    assert.equal(hasGuestKeysToMove('u1'), false);
  } finally {
    if (saved) Object.defineProperty(globalThis, 'localStorage', saved);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});
