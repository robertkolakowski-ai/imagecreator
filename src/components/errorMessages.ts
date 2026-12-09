export interface FriendlyError {
  /** Klar norsk melding til brukeren. */
  message: string;
  /** Teknisk detalj (originalmelding) for liten tekst. */
  detail?: string;
}

/** Oversetter rå feilmeldinger (Failed to fetch, HTTP 429 osv.) til forståelig norsk. */
export function friendlyGenerationError(raw: unknown): FriendlyError {
  const original =
    raw instanceof Error ? raw.message : typeof raw === 'string' ? raw : '';
  const text = original.toLowerCase();
  const detail = original && original.length > 0 ? original : undefined;

  if (!original) {
    return { message: 'Ukjent feil under bildegenerering. Prøv igjen.' };
  }
  if (/\b429\b|rate.?limit|too many|for mange forespørsler/.test(text)) {
    return { message: 'For mange forespørsler – vent litt og prøv igjen.', detail };
  }
  if (/\b(401|403)\b|unauthori[sz]ed|forbidden|pin|ugyldig nøkkel|invalid api key|mangler.*nøkkel|missing.*key|api.?key/.test(text)) {
    return {
      message:
        'Ingen tilgang: feil eller manglende PIN/API-nøkkel. Sjekk Innstillinger & Nøkler.',
      detail,
    };
  }
  if (/timeout|timed out|tidsavbrudd|aborted|504/.test(text)) {
    return {
      message: 'Forespørselen tok for lang tid (tidsavbrudd). Prøv igjen om litt.',
      detail,
    };
  }
  if (/failed to fetch|networkerror|network request failed|nettverk|load failed|econnrefused|fetch failed|kunne ikke nå/.test(text)) {
    return {
      message:
        'Får ikke kontakt med serveren. Sjekk internettforbindelsen din og prøv igjen.',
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
