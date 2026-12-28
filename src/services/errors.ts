import { logError } from './errorReport';

/** En feil med tekst som er skrevet for brukeren. Alle andre feil vises som en vanlig, kort beskjed. */
export class UserError extends Error {}

export const CONNECTION_ERROR = 'Fikk ikke kontakt med bildetjenesten. Sjekk nettet, og prøv igjen.';

export const CANCELLED_PAID = 'Du avbrøt. fal.ai kan likevel ha tatt betalt for bildet.';

/** Et bilde som er bestilt hos en betalt tjeneste, kan ikke alltid stoppes der. */
export const mayCost = (model: { qualityTier?: string; imageModel?: string }): boolean =>
  model.imageModel !== 'flux_free' && (model.qualityTier !== 'free' || (model.imageModel ?? 'auto') !== 'auto');

/** Teksten som vises. Tekniske detaljer havner i konsollen og i «Meld fra om feil», ikke hos brukeren. */
export function errorText(err: unknown, fallback = 'Noe gikk galt. Prøv igjen.'): string {
  logError(err);
  if (err instanceof UserError) return err.message;
  console.error(err);
  // Nettleserne melder nettverksfeil på engelsk («Failed to fetch», «Load failed»).
  if (err instanceof TypeError && /fetch|load failed|network/i.test(err.message)) return CONNECTION_ERROR;
  return fallback;
}

/** Slutter å vente når brukeren avbryter, også for tjenester som ikke kan stoppes selv. */
export function untilAborted<T>(work: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return work;
  return new Promise<T>((resolve, reject) => {
    const stop = () => reject(signal.reason);
    if (signal.aborted) stop();
    else signal.addEventListener('abort', stop, { once: true });
    work.then(resolve, reject).finally(() => signal.removeEventListener('abort', stop));
  });
}
