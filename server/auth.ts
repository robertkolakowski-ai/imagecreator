import { createHash, timingSafeEqual } from 'crypto';

/**
 * Valgfri PIN-/tilgangskodebeskyttelse (STUDIO_ACCESS_CODE) for offentlige Vercel/VPS-sider.
 * Sikker som standard: serverens betalte API-nøkler (FAL_KEY, TOGETHER_API_KEY,
 * OPENAI_API_KEY, GEMINI_API_KEY) brukes kun når STUDIO_ACCESS_CODE er satt og
 * brukeren oppgir riktig kode. Sett ALLOW_UNPROTECTED_SERVER_KEYS=true for private deploys.
 * Uten kode fungerer appen fortsatt trygt i 0 kr Gratis-modus (og gratis HF_TOKEN).
 *
 * Merk: Dette er en enkel delt adgangskode (ikke brukerkonto/JWT). Den er ment som
 * et lett beskyttelseslag for personlige/venne-deploys, ikke som full enterprise-auth.
 */
export function isServerPinConfigured(): boolean {
  return Boolean(process.env.STUDIO_ACCESS_CODE?.trim());
}

/** Eksplisitt opt-out for private/lokale deploys: betalte server-nøkler uten PIN. */
export function allowUnprotectedServerKeys(): boolean {
  return process.env.ALLOW_UNPROTECTED_SERVER_KEYS?.trim().toLowerCase() === 'true';
}

function sha256(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

/** Konstant-tid sammenligning (hash først, slik at lengden ikke lekkes). */
export function pinMatches(providedPin?: string | null): boolean {
  const required = process.env.STUDIO_ACCESS_CODE?.trim();
  if (!required || !providedPin) return false;
  return timingSafeEqual(sha256(providedPin.trim()), sha256(required));
}

/**
 * Er forespørselen godkjent til å bruke serverens BETALTE nøkler?
 * Sikker som standard: krever at STUDIO_ACCESS_CODE er satt og riktig PIN oppgitt.
 * ALLOW_UNPROTECTED_SERVER_KEYS=true gjenoppretter gammel oppførsel (kun private deploys).
 */
export function isRequestPinAuthorized(providedPin?: string | null): boolean {
  if (!isServerPinConfigured()) return allowUnprotectedServerKeys();
  return pinMatches(providedPin);
}

export type ServerKeyName = 'fal' | 'hf' | 'together' | 'openai' | 'gemini';

const SERVER_KEY_ENV: Record<ServerKeyName, string> = {
  fal: 'FAL_KEY',
  hf: 'HF_TOKEN',
  together: 'TOGETHER_API_KEY',
  openai: 'OPENAI_API_KEY',
  gemini: 'GEMINI_API_KEY',
};

/**
 * Henter en server-nøkkel fra miljøet, eller '' hvis den er låst.
 * Gratis HF_TOKEN kan brukes uten PIN når ingen PIN er konfigurert.
 */
export function resolveServerKey(name: ServerKeyName, providedPin?: string | null): string {
  const value = process.env[SERVER_KEY_ENV[name]]?.trim() || '';
  if (!value) return '';
  if (name === 'hf' && !isServerPinConfigured()) return value;
  return isRequestPinAuthorized(providedPin) ? value : '';
}

export type PublicServerKeyConfig = {
  fal: boolean;
  hf: boolean;
  together: boolean;
  openai: boolean;
  gemini: boolean;
};

export function getServerKeyConfig(): PublicServerKeyConfig {
  return {
    fal: Boolean(process.env.FAL_KEY),
    hf: Boolean(process.env.HF_TOKEN),
    together: Boolean(process.env.TOGETHER_API_KEY),
    openai: Boolean(process.env.OPENAI_API_KEY),
    gemini: Boolean(process.env.GEMINI_API_KEY),
  };
}

/**
 * Ikke lekk hvilke leverandørnøkler som er konfigurert til uautoriserte klienter,
 * og meld aldri betalte server-nøkler som tilgjengelige når de er låst.
 */
export function getPublicServerKeyConfig(providedPin?: string | null): PublicServerKeyConfig {
  const authorized = isRequestPinAuthorized(providedPin);
  const cfg = getServerKeyConfig();
  if (authorized) return cfg;
  // Ikke godkjent: kun gratis HF-token kan være åpen (og bare uten konfigurert PIN).
  return {
    fal: false,
    together: false,
    openai: false,
    gemini: false,
    hf: cfg.hf && !isServerPinConfigured(),
  };
}

/** Skal serverens nøkkelstatus vises for denne klienten? */
export function areServerKeysVisible(providedPin?: string | null): boolean {
  return isRequestPinAuthorized(providedPin) || !isServerPinConfigured();
}
