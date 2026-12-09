import type { ProviderApiKeys } from '../types/studio';
import {
  VaultEnvelope,
  decryptWithPassphrase,
  encryptWithPassphrase,
  isVaultEnvelope,
} from './keyVault';

/** Klartekst-kopi (localStorage) eller økt-kopi (sessionStorage). Samme nøkkel som tidligere versjoner. */
export const KEYS_STORAGE_KEY = 'imagecreator_api_keys_v1';
/** Passfrase-kryptert kopi (localStorage). */
export const KEYS_VAULT_STORAGE_KEY = 'imagecreator_api_keys_vault_v1';
/** Valgt lagringsmodus (ingen hemmeligheter). */
export const KEYS_MODE_STORAGE_KEY = 'imagecreator_key_storage_mode_v1';

/** 'device' = husk på denne enheten (localStorage). 'session' = bare denne økten (sessionStorage). */
export type KeyStorageMode = 'device' | 'session';

export interface KeyStores {
  local: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  session: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
}

export interface InitialKeyState {
  mode: KeyStorageMode;
  keys: ProviderApiKeys;
  /** Det finnes en kryptert kopi som ikke er låst opp ennå; nøklene er da tomme i minnet. */
  locked: boolean;
  envelope: VaultEnvelope | null;
}

function safeGet(s: KeyStores['local'], key: string): string | null {
  try {
    return s.getItem(key);
  } catch {
    return null;
  }
}

function safeRemove(s: KeyStores['local'], key: string) {
  try {
    s.removeItem(key);
  } catch {
    // ignorer
  }
}

function parseKeys(raw: string | null, defaults: ProviderApiKeys): ProviderApiKeys | null {
  if (!raw) return null;
  try {
    return { ...defaults, ...(JSON.parse(raw) as Partial<ProviderApiKeys>) };
  } catch {
    return null;
  }
}

function readEnvelope(stores: KeyStores): VaultEnvelope | null {
  const raw = safeGet(stores.local, KEYS_VAULT_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isVaultEnvelope(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function readMode(stores: KeyStores): KeyStorageMode {
  return safeGet(stores.local, KEYS_MODE_STORAGE_KEY) === 'session' ? 'session' : 'device';
}

/** Leser lagrede nøkler ved oppstart. Standard (ingen valg gjort) er klartekst i localStorage, som før. */
export function loadInitialKeyState(stores: KeyStores, defaults: ProviderApiKeys): InitialKeyState {
  const mode = readMode(stores);
  const envelope = readEnvelope(stores);
  if (envelope) {
    return { mode: 'device', keys: defaults, locked: true, envelope };
  }
  if (mode === 'session') {
    return {
      mode,
      keys: parseKeys(safeGet(stores.session, KEYS_STORAGE_KEY), defaults) ?? defaults,
      locked: false,
      envelope: null,
    };
  }
  return {
    mode: 'device',
    keys: parseKeys(safeGet(stores.local, KEYS_STORAGE_KEY), defaults) ?? defaults,
    locked: false,
    envelope: null,
  };
}

/**
 * Skriver nøklene i valgt modus og fjerner alle andre kopier, slik at statusteksten alltid er sann:
 *  - session: kun sessionStorage
 *  - device + passfrase: kun kryptert konvolutt i localStorage
 *  - device: kun klartekst i localStorage
 */
export async function persistKeys(
  stores: KeyStores,
  mode: KeyStorageMode,
  keys: ProviderApiKeys,
  passphrase: string | null
): Promise<void> {
  const json = JSON.stringify(keys);
  stores.local.setItem(KEYS_MODE_STORAGE_KEY, mode);
  if (mode === 'session') {
    stores.session.setItem(KEYS_STORAGE_KEY, json);
    safeRemove(stores.local, KEYS_STORAGE_KEY);
    safeRemove(stores.local, KEYS_VAULT_STORAGE_KEY);
    return;
  }
  if (passphrase) {
    const envelope = await encryptWithPassphrase(json, passphrase);
    stores.local.setItem(KEYS_VAULT_STORAGE_KEY, JSON.stringify(envelope));
    safeRemove(stores.local, KEYS_STORAGE_KEY);
    safeRemove(stores.session, KEYS_STORAGE_KEY);
    return;
  }
  stores.local.setItem(KEYS_STORAGE_KEY, json);
  safeRemove(stores.local, KEYS_VAULT_STORAGE_KEY);
  safeRemove(stores.session, KEYS_STORAGE_KEY);
}

/** Låser opp en kryptert kopi. Kaster VaultError ved feil passfrase. */
export async function unlockKeys(
  envelope: VaultEnvelope,
  passphrase: string,
  defaults: ProviderApiKeys
): Promise<ProviderApiKeys> {
  const json = await decryptWithPassphrase(envelope, passphrase);
  return { ...defaults, ...(JSON.parse(json) as Partial<ProviderApiKeys>) };
}

/** Sletter alle lagrede kopier av nøklene (klartekst, økt og kryptert). Modusvalget beholdes. */
export function forgetStoredKeys(stores: KeyStores) {
  safeRemove(stores.local, KEYS_STORAGE_KEY);
  safeRemove(stores.local, KEYS_VAULT_STORAGE_KEY);
  safeRemove(stores.session, KEYS_STORAGE_KEY);
}

/** Sann statustekst for hvor nøklene ligger akkurat nå. */
export function keyStorageStatusLabel(mode: KeyStorageMode, encrypted: boolean): string {
  if (mode === 'session') return 'Bare denne økten';
  if (encrypted) return 'Kryptert med passfrase';
  return 'Lagres kun lokalt i denne nettleseren';
}
