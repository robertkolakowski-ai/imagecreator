import { StudioApiError } from '../services/studioApiError';

export interface FriendlyError {
  /** Klar norsk melding til brukeren. */
  message: string;
  /** Teknisk detalj (originalmelding) for liten tekst. */
  detail?: string;
}

/** Tekstbasert reserve for vanlige Error/streng-verdier (eldre lagrede feil, nettleser-feil). */
function friendlyFromText(raw: unknown): FriendlyError {
  const original = raw instanceof Error ? raw.message : typeof raw === 'string' ? raw : '';
  const text = original.toLowerCase();
  const detail = original && original.length > 0 ? original : undefined;

  if (!original) {
    return { message: 'Ukjent feil under bildegenerering. Prøv igjen.' };
  }
  if (/\b429\b|rate.?limit|too many|for mange forespørsler/.test(text)) {
    return { message: 'For mange forespørsler – vent litt og prøv igjen.', detail };
  }
  if (
    /\b(401|403)\b|unauthori[sz]ed|forbidden|pin|ugyldig nøkkel|invalid api key|mangler.*nøkkel|missing.*key|api.?key/.test(
      text
    )
  ) {
    return {
      message: 'Ingen tilgang: feil eller manglende PIN/API-nøkkel. Sjekk Innstillinger & Nøkler.',
      detail,
    };
  }
  if (/timeout|timed out|tidsavbrudd|aborted|504/.test(text)) {
    return {
      message: 'Forespørselen tok for lang tid (tidsavbrudd). Prøv igjen om litt.',
      detail,
    };
  }
  if (
    /failed to fetch|networkerror|network request failed|nettverk|load failed|econnrefused|fetch failed|kunne ikke nå/.test(
      text
    )
  ) {
    return {
      message: 'Får ikke kontakt med serveren. Sjekk internettforbindelsen din og prøv igjen.',
      detail,
    };
  }
  if (/queue|kø\b|busy|overbelast|overloaded|capacity|503|zerogpu|quota/.test(text)) {
    return {
      message:
        'Bildetjenesten er full eller overbelastet akkurat nå (kø). Vent litt og prøv igjen.',
      detail,
    };
  }
  if (/\b5\d\d\b|internal server error/.test(text)) {
    return {
      message: 'Tjenesten svarte med en serverfeil. Prøv igjen om litt.',
      detail,
    };
  }
  return { message: original, detail: undefined };
}

/** Mapper en typet API-feil til norsk brukermelding (ingen tekst-regex). */
function friendlyFromApiError(err: StudioApiError): FriendlyError {
  const detail = err.errorMessage || undefined;
  switch (err.code) {
    case 'rate_limited': {
      const wait = err.retryAfterSeconds;
      return {
        message:
          wait && wait > 0
            ? `For mange forespørsler – prøv igjen om ${wait} ${wait === 1 ? 'sekund' : 'sekunder'}.`
            : 'For mange forespørsler – vent litt og prøv igjen.',
        detail,
      };
    }
    case 'unauthorized':
      return {
        message:
          'Ingen tilgang: feil eller manglende PIN/API-nøkkel. Sjekk Innstillinger & Nøkler.',
        detail,
      };
    case 'budget_exceeded':
      return {
        message:
          err.errorMessage ||
          'Dagens budsjett for serverens betalte nøkler er brukt opp. Legg inn din egen API-nøkkel eller prøv igjen i morgen.',
      };
    case 'validation':
      return {
        message:
          err.errorMessage ||
          'Forespørselen ble avvist fordi noe i den er ugyldig. Sjekk innholdet og prøv igjen.',
      };
    case 'timeout':
      return {
        message: 'Forespørselen tok for lang tid (tidsavbrudd). Prøv igjen om litt.',
        detail,
      };
    case 'network':
      return {
        message: 'Får ikke kontakt med serveren. Sjekk internettforbindelsen din og prøv igjen.',
        detail,
      };
    case 'provider_unavailable':
      return {
        message:
          'Bildetjenesten er full eller overbelastet akkurat nå (kø). Vent litt og prøv igjen.',
        detail,
      };
    default:
      return err.errorMessage
        ? friendlyFromText(err.errorMessage)
        : {
            message: 'Ukjent feil under bildegenerering. Prøv igjen.',
            detail: `HTTP ${err.status}`,
          };
  }
}

/** Oversetter feil (StudioApiError eller rå tekst/Error) til forståelig norsk. */
export function friendlyGenerationError(raw: unknown): FriendlyError {
  if (raw instanceof StudioApiError) return friendlyFromApiError(raw);
  return friendlyFromText(raw);
}
