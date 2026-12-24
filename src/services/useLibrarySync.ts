import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import { syncLibrary, type LibraryEntry, type LibraryKind, type LocalLibrary } from './librarySync';

export type SyncStatus = 'off' | 'syncing' | 'synced' | 'error';

/**
 * Holder én type innhold i takt med skyen: ved oppstart, litt etter hver endring,
 * og når vinduet får fokus igjen (endringer fra andre enheter).
 */
export function useLibrarySync<T extends LibraryEntry>(options: {
  userId: string | null;
  kind: LibraryKind;
  /** Lokale data er lest inn, og brukeren er godkjent. */
  active: boolean;
  local: LocalLibrary<T>;
  /** Ny verdi betyr at noe er endret lokalt. */
  changeToken: unknown;
}): { status: SyncStatus; error: string | null; syncNow: () => Promise<boolean> } {
  const { userId, kind, active, changeToken } = options;
  const local = useRef(options.local);
  local.current = options.local;
  const [status, setStatus] = useState<SyncStatus>('off');
  const [error, setError] = useState<string | null>(null);
  const running = useRef<Promise<boolean> | null>(null);
  const again = useRef(false);

  const syncNow = useCallback(async (): Promise<boolean> => {
    if (!active || !userId || !supabase) return false;
    if (running.current) {
      again.current = true;
      return running.current;
    }
    const run = async () => {
      let ok = false;
      setStatus('syncing');
      do {
        again.current = false;
        try {
          const errors = await syncLibrary<T>(supabase!, userId, kind, {
            read: () => local.current.read(),
            put: (entry, unchanged) => local.current.put(entry, unchanged),
            remove: (id) => local.current.remove(id),
          });
          ok = errors.length === 0;
          setError(errors[0] ?? null);
        } catch (err) {
          ok = false;
          setError(err instanceof Error ? err.message : String(err));
        }
      } while (again.current);
      setStatus(ok ? 'synced' : 'error');
      return ok;
    };
    running.current = run().finally(() => { running.current = null; });
    return running.current;
  }, [active, userId, kind]);

  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => void syncNow(), 800);
    return () => window.clearTimeout(timer);
  }, [active, changeToken, syncNow]);

  useEffect(() => {
    if (!active) return;
    const wake = () => { if (document.visibilityState === 'visible') void syncNow(); };
    window.addEventListener('online', wake);
    document.addEventListener('visibilitychange', wake);
    return () => {
      window.removeEventListener('online', wake);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [active, syncNow]);

  return { status, error, syncNow };
}
