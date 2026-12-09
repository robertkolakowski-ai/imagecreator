import { useCallback, useRef, useState } from 'react';
import type { ProviderApiKeys } from '../types/studio';
import {
  InitialKeyState,
  KeyStorageMode,
  KeyStores,
  forgetStoredKeys,
  loadInitialKeyState,
  persistKeys,
  unlockKeys,
} from './apiKeyStorage';
import { VaultError, VaultEnvelope } from './keyVault';

function browserStores(): KeyStores {
  // Tilgang til storage kan kaste (blokkerte informasjonskapsler). Da faller vi tilbake til minnet.
  const memory = () => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  };
  let local: KeyStores['local'];
  let session: KeyStores['session'];
  try {
    local = window.localStorage;
    local.getItem('x');
  } catch {
    local = memory();
  }
  try {
    session = window.sessionStorage;
    session.getItem('x');
  } catch {
    session = memory();
  }
  return { local, session };
}

export interface ApiKeyStorage {
  apiKeys: ProviderApiKeys;
  /** Setter nøklene i minnet og lagrer dem i valgt modus. */
  setApiKeys: (next: ProviderApiKeys) => void;
  mode: KeyStorageMode;
  /** Den lagrede kopien er kryptert med passfrase. */
  encrypted: boolean;
  /** En kryptert kopi finnes, men er ikke låst opp ennå (nøklene er tomme i minnet). */
  locked: boolean;
  /** Bytter lagringsmodus. 'session' fjerner kopien på enheten (og krypteringen). */
  setMode: (mode: KeyStorageMode) => void;
  /** Slår på kryptering av den lagrede kopien. Passfrasen holdes bare i minnet. */
  enableEncryption: (passphrase: string) => Promise<void>;
  /** Slår av kryptering (krever at nøklene er låst opp). Lagrer klartekst på enheten igjen. */
  disableEncryption: () => Promise<void>;
  unlock: (passphrase: string) => Promise<void>;
  /** Sletter alle lagrede kopier og tømmer nøklene i minnet. */
  forget: () => void;
  storageError: string | null;
}

/** Eier API-nøklene i appen: lagringsmodus, valgfri passfrase-kryptering og opplåsing. */
export function useApiKeyStorage(defaults: ProviderApiKeys): ApiKeyStorage {
  const storesRef = useRef<KeyStores | null>(null);
  if (!storesRef.current) storesRef.current = browserStores();
  const stores = storesRef.current;

  const [initial] = useState<InitialKeyState>(() => loadInitialKeyState(stores, defaults));
  const [apiKeys, setKeys] = useState<ProviderApiKeys>(initial.keys);
  const [mode, setModeState] = useState<KeyStorageMode>(initial.mode);
  const [encrypted, setEncrypted] = useState<boolean>(initial.locked);
  const [locked, setLocked] = useState<boolean>(initial.locked);
  const [storageError, setStorageError] = useState<string | null>(null);

  const envelopeRef = useRef<VaultEnvelope | null>(initial.envelope);
  // Passfrasen finnes kun i minnet så lenge fanen er åpen, og skrives aldri til lagring.
  const passphraseRef = useRef<string | null>(null);
  const writeSeq = useRef(0);

  const write = useCallback(
    async (keys: ProviderApiKeys, nextMode: KeyStorageMode, passphrase: string | null) => {
      const seq = ++writeSeq.current;
      try {
        await persistKeys(stores, nextMode, keys, passphrase);
        if (seq === writeSeq.current) setStorageError(null);
      } catch (e) {
        if (seq === writeSeq.current) {
          setStorageError(
            e instanceof VaultError
              ? e.message
              : 'Kunne ikke lagre nøklene i denne nettleseren. De gjelder bare til du lukker fanen.'
          );
        }
      }
    },
    [stores]
  );

  const setApiKeys = useCallback(
    (next: ProviderApiKeys) => {
      setKeys(next);
      // Mens en kryptert kopi er låst, skrives ingenting (ellers ville den bli overskrevet med tomme nøkler).
      if (locked) return;
      void write(next, mode, passphraseRef.current);
    },
    [locked, mode, write]
  );

  const setMode = useCallback(
    (nextMode: KeyStorageMode) => {
      if (locked || nextMode === mode) return;
      if (nextMode === 'session') {
        passphraseRef.current = null;
        setEncrypted(false);
      }
      setModeState(nextMode);
      void write(apiKeys, nextMode, nextMode === 'session' ? null : passphraseRef.current);
    },
    [apiKeys, locked, mode, write]
  );

  const enableEncryption = useCallback(
    async (passphrase: string) => {
      if (locked || mode !== 'device') return;
      // Skriv først; slå på tilstanden bare hvis krypteringen lyktes.
      await persistKeys(stores, 'device', apiKeys, passphrase);
      passphraseRef.current = passphrase;
      setEncrypted(true);
      setStorageError(null);
    },
    [apiKeys, locked, mode, stores]
  );

  const disableEncryption = useCallback(async () => {
    if (locked) return;
    passphraseRef.current = null;
    setEncrypted(false);
    await write(apiKeys, 'device', null);
  }, [apiKeys, locked, write]);

  const unlock = useCallback(
    async (passphrase: string) => {
      const envelope = envelopeRef.current;
      if (!envelope) return;
      const keys = await unlockKeys(envelope, passphrase, defaults);
      passphraseRef.current = passphrase;
      setKeys(keys);
      setLocked(false);
      setEncrypted(true);
    },
    [defaults]
  );

  const forget = useCallback(() => {
    forgetStoredKeys(stores);
    passphraseRef.current = null;
    envelopeRef.current = null;
    setKeys(defaults);
    setEncrypted(false);
    setLocked(false);
    setStorageError(null);
  }, [defaults, stores]);

  return {
    apiKeys,
    setApiKeys,
    mode,
    encrypted,
    locked,
    setMode,
    enableEncryption,
    disableEncryption,
    unlock,
    forget,
    storageError,
  };
}
