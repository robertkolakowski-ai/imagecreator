import { useCallback, useEffect, useState } from 'react';
import type { MainTabId } from '../types/studio';

interface TabState {
  tab?: MainTabId;
}

/** Aktiv side som følger tilbakeknappen, så den går ett steg tilbake i stedet for å lukke appen. */
export function useTabHistory(initial: MainTabId): [MainTabId, (tab: MainTabId) => void] {
  const [tab, setTab] = useState<MainTabId>(
    // Beholdes ved oppfriskning, så man havner på siden man var på.
    () => (window.history.state as TabState | null)?.tab ?? initial
  );

  useEffect(() => {
    const state = window.history.state as TabState | null;
    if (!state?.tab) window.history.replaceState({ ...state, tab: initial }, '');
    const onPopState = (event: PopStateEvent) =>
      setTab((event.state as TabState | null)?.tab ?? initial);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [initial]);

  const selectTab = useCallback((next: MainTabId) => {
    const current = (window.history.state as TabState | null)?.tab;
    if (current !== next) {
      window.history.pushState({ tab: next }, '');
      setTab(next);
    }
    window.scrollTo(0, 0);
  }, []);

  return [tab, selectTab];
}
