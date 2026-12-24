import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

const RELOADED_KEY = 'imagecreator_reloaded_at';
const RELOAD_PAUSE_MS = 60_000;
const PRELOAD_DELAY_MS = 2_000;

const importers: Array<() => Promise<unknown>> = [];

/** Laster siden på nytt, men høyst én gang i minuttet, så en varig feil ikke gir en evig løkke. */
function reloadOnce(): boolean {
  const last = Number(sessionStorage.getItem(RELOADED_KEY) || 0);
  if (!navigator.onLine || Date.now() - last < RELOAD_PAUSE_MS) return false;
  sessionStorage.setItem(RELOADED_KEY, String(Date.now()));
  window.location.reload();
  return true;
}

/**
 * Som React.lazy, men tåler at appen har stått åpen over en ny publisering.
 * Da finnes ikke de gamle filene lenger, og en ny innlasting henter den nye versjonen.
 */
export function lazyView<C extends ComponentType<any>>(
  importer: () => Promise<{ default: C }>
): LazyExoticComponent<C> {
  importers.push(importer);
  return lazy(async () => {
    try {
      return await importer();
    } catch (error) {
      if (reloadOnce()) return new Promise<never>(() => {});
      throw error;
    }
  });
}

/** Henter alle sidene i bakgrunnen, så de åpner med en gang og finnes etter en ny publisering. */
export function preloadViews(): () => void {
  const timer = window.setTimeout(() => {
    importers.forEach((load) => load().catch(() => {}));
  }, PRELOAD_DELAY_MS);
  return () => window.clearTimeout(timer);
}
