import { TITLES } from '../data/navigation';
import type { MainTabId } from '../types/studio';
import { isInstalledApp } from './installApp';

interface LoggedError {
  time: string;
  page: string;
  text: string;
}

const LOG_KEY = 'imagecreator_errors_v1';
const MAX_ERRORS = 5;

const clock = () => new Date().toLocaleString('nb-NO', { dateStyle: 'short', timeStyle: 'short' });

/** Nettadresser og lange koder kan inneholde nøkler eller bilder, og skal ikke være med. */
export const scrubError = (text: string): string =>
  text
    .replace(/(?:https?|data|blob):\S+/g, '[adresse]')
    .replace(/[\w+/=:.-]{24,}/g, '[kode]')
    .slice(0, 160);

function readLog(): LoggedError[] {
  try {
    return JSON.parse(sessionStorage.getItem(LOG_KEY) ?? '[]') as LoggedError[];
  } catch {
    return [];
  }
}

/** Husker de siste feilene til fanen lukkes, så de kan bli med i «Meld fra om feil». */
export function logError(error: unknown): void {
  try {
    const tab = (window.history.state as { tab?: MainTabId } | null)?.tab ?? 'start';
    const text = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    const entry = { time: clock(), page: TITLES[tab], text: scrubError(text) };
    sessionStorage.setItem(LOG_KEY, JSON.stringify([...readLog(), entry].slice(-MAX_ERRORS)));
  } catch {
    // Loggen er bare til hjelp. Den skal aldri lage en ny feil.
  }
}

/** Teksten brukeren sender selv. Tekst fra Lag, bilder, nøkler og konto er ikke med. */
export function buildReport(whatHappened: string): string {
  const errors = readLog();
  return [
    'Feil i Bildeappen',
    '',
    whatHappened.trim() || '(Skriv hva som skjedde)',
    '',
    `Tid: ${clock()}`,
    `Utgave: ${__APP_VERSION__}`,
    `Åpnet fra: ${isInstalledApp() ? 'hjemskjermen' : 'nettleseren'}`,
    `Skjerm: ${window.innerWidth} × ${window.innerHeight}`,
    `Nett: ${navigator.onLine ? 'ja' : 'nei'}`,
    `Nettleser: ${navigator.userAgent}`,
    ...(errors.length > 0 ? ['', 'Siste feil:', ...errors.map((e) => `${e.time}, ${e.page}: ${e.text}`)] : []),
  ].join('\n');
}
