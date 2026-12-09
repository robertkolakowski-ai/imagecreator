import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  KEYS_MODE_STORAGE_KEY,
  KEYS_STORAGE_KEY,
  KEYS_VAULT_STORAGE_KEY,
  KeyStores,
  forgetStoredKeys,
  loadInitialKeyState,
  persistKeys,
  unlockKeys,
} from '../src/services/apiKeyStorage';
import { VaultError } from '../src/services/keyVault';
import type { ProviderApiKeys } from '../src/types/studio';

const DEFAULTS: ProviderApiKeys = {
  activeProvider: 'builtin_free',
  falKey: '',
  hfToken: '',
  togetherKey: '',
  openaiKey: '',
  geminiKey: '',
  accessPin: '',
};
const KEYS: ProviderApiKeys = { ...DEFAULTS, falKey: 'fal_secret', hfToken: 'hf_secret' };

function fakeStores(): KeyStores & { l: Map<string, string>; s: Map<string, string> } {
  const mk = (m: Map<string, string>) => ({
    getItem: (k: string) => (m.has(k) ? (m.get(k) as string) : null),
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  });
  const l = new Map<string, string>();
  const s = new Map<string, string>();
  return { local: mk(l), session: mk(s), l, s };
}

describe('apiKeyStorage', () => {
  it('standard: klartekst i localStorage og overlever "reload"', async () => {
    const st = fakeStores();
    await persistKeys(st, 'device', KEYS, null);
    assert.ok(st.l.get(KEYS_STORAGE_KEY)?.includes('fal_secret'));
    assert.equal(st.s.size, 0);
    const init = loadInitialKeyState(st, DEFAULTS);
    assert.equal(init.mode, 'device');
    assert.equal(init.locked, false);
    assert.equal(init.keys.falKey, 'fal_secret');
  });

  it('bare denne økten: sessionStorage, og localStorage-kopien fjernes', async () => {
    const st = fakeStores();
    await persistKeys(st, 'device', KEYS, null);
    await persistKeys(st, 'session', KEYS, null);
    assert.equal(st.l.has(KEYS_STORAGE_KEY), false);
    assert.equal(st.l.has(KEYS_VAULT_STORAGE_KEY), false);
    assert.ok(st.s.get(KEYS_STORAGE_KEY)?.includes('fal_secret'));
    assert.equal(st.l.get(KEYS_MODE_STORAGE_KEY), 'session');
    // Ny fane: sessionStorage er tom, men valget består
    st.s.clear();
    const init = loadInitialKeyState(st, DEFAULTS);
    assert.equal(init.mode, 'session');
    assert.equal(init.keys.falKey, '');
  });

  it('kryptert: ingen klartekst igjen, starter låst, låses opp med riktig passfrase', async () => {
    const st = fakeStores();
    await persistKeys(st, 'device', KEYS, null);
    await persistKeys(st, 'device', KEYS, 'min hemmelige frase');
    assert.equal(st.l.has(KEYS_STORAGE_KEY), false);
    const stored = st.l.get(KEYS_VAULT_STORAGE_KEY) as string;
    assert.ok(!stored.includes('fal_secret'));

    const init = loadInitialKeyState(st, DEFAULTS);
    assert.equal(init.locked, true);
    assert.equal(init.keys.falKey, '');
    assert.ok(init.envelope);

    await assert.rejects(
      () => unlockKeys(init.envelope!, 'feil frase her', DEFAULTS),
      (e: unknown) => e instanceof VaultError && e.code === 'wrong_passphrase'
    );
    const keys = await unlockKeys(init.envelope!, 'min hemmelige frase', DEFAULTS);
    assert.equal(keys.falKey, 'fal_secret');
    assert.equal(keys.hfToken, 'hf_secret');
  });

  it('bytte fra kryptert til klartekst fjerner den krypterte kopien', async () => {
    const st = fakeStores();
    await persistKeys(st, 'device', KEYS, 'min hemmelige frase');
    await persistKeys(st, 'device', KEYS, null);
    assert.equal(st.l.has(KEYS_VAULT_STORAGE_KEY), false);
    assert.ok(st.l.has(KEYS_STORAGE_KEY));
  });

  it('glem nøklene sletter alle kopier', async () => {
    const st = fakeStores();
    await persistKeys(st, 'device', KEYS, 'min hemmelige frase');
    forgetStoredKeys(st);
    assert.equal(st.l.has(KEYS_VAULT_STORAGE_KEY), false);
    const init = loadInitialKeyState(st, DEFAULTS);
    assert.equal(init.locked, false);
    assert.equal(init.keys.falKey, '');
  });

  it('skadet kryptert kopi blir ignorert som konvolutt (ingen krasj)', () => {
    const st = fakeStores();
    st.l.set(KEYS_VAULT_STORAGE_KEY, '{not json');
    const init = loadInitialKeyState(st, DEFAULTS);
    assert.equal(init.locked, false);
  });
});

describe('keyStorageStatusLabel', () => {
  it('beskriver lagringen sant', async () => {
    const { keyStorageStatusLabel } = await import('../src/services/apiKeyStorage');
    assert.equal(keyStorageStatusLabel('device', false), 'Lagres kun lokalt i denne nettleseren');
    assert.equal(keyStorageStatusLabel('device', true), 'Kryptert med passfrase');
    assert.equal(keyStorageStatusLabel('session', false), 'Bare denne økten');
    assert.equal(keyStorageStatusLabel('session', true), 'Bare denne økten');
  });
});
