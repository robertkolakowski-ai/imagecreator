import { useEffect, useRef } from 'react';
import { deleteDatabase, scopedName } from './storageDb';

/** Påbegynt arbeid, så tekst og valg er der igjen når appen åpnes på nytt. IndexedDB har plass til bilder. */
const DB_NAME = 'imagecreator_drafts_v1';
const STORE = 'drafts';

async function access<T>(userId: string | null, mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(scopedName(DB_NAME, userId), 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export const deleteLocalDrafts = (userId: string): Promise<void> => deleteDatabase(scopedName(DB_NAME, userId));

function same(a: object, b: object): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof typeof a>;
  return [...keys].every((key) => a[key] === b[key]);
}

const SAVE_DELAY_MS = 300;

/**
 * Husker `value` under `name`. `restore` kalles én gang med det som lå lagret,
 * men ikke hvis brukeren allerede har begynt å endre noe.
 */
export function useDraft<T extends object>(name: string, userId: string | null, value: T, restore: (saved: Partial<T>) => void): void {
  const latest = useRef(value);
  // Samme objekt så lenge innholdet er likt, så lagringen ikke starter på nytt ved hver visning.
  if (!same(latest.current, value)) latest.current = value;
  const current = latest.current;
  const ready = useRef(false);
  const saved = useRef(value);

  const save = useRef(() => {
    if (!ready.current || saved.current === latest.current) return;
    saved.current = latest.current;
    // Uten IndexedDB (privat modus) huskes ingenting, og appen virker som ellers.
    access(userId, 'readwrite', (store) => store.put(latest.current, name)).catch(() => {});
  }).current;

  useEffect(() => {
    let active = true;
    const initial = latest.current;
    access<T | undefined>(userId, 'readonly', (store) => store.get(name) as IDBRequest<T | undefined>)
      .then((draft) => {
        if (active && draft && latest.current === initial) restore(draft);
      })
      .catch(() => {})
      .finally(() => {
        ready.current = true;
        if (active) save();
      });
    const onHide = () => document.visibilityState === 'hidden' && save();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onHide);
      save();
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(save, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [current]);
}
