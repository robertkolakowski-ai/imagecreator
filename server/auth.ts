/**
 * Valgfri PIN-/tilgangskodebeskyttelse (STUDIO_ACCESS_CODE) for offentlige Vercel/VPS-sider.
 * Hvis STUDIO_ACCESS_CODE er satt i miljøvariabler på serveren, låses serverens
 * API-nøkler (FAL_KEY, HF_TOKEN, OPENAI_API_KEY, osv.) kun opp når brukeren oppgir riktig kode.
 * Uten kode fungerer appen fortsatt trygt i 0 kr Gratis-modus.
 *
 * Merk: Dette er en enkel delt adgangskode (ikke brukerkonto/JWT). Den er ment som
 * et lett beskyttelseslag for personlige/venne-deploys, ikke som full enterprise-auth.
 */
export function isServerPinConfigured(): boolean {
  return Boolean(process.env.STUDIO_ACCESS_CODE?.trim());
}

export function isRequestPinAuthorized(providedPin?: string | null): boolean {
  const required = process.env.STUDIO_ACCESS_CODE?.trim();
  if (!required) return true;
  if (!providedPin) return false;
  return providedPin.trim() === required;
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
 * Ikke lekk hvilke leverandørnøkler som er konfigurert til uautoriserte klienter.
 * Når PIN er satt men ikke godkjent, returnerer vi "false" for alle.
 */
export function getPublicServerKeyConfig(authorized: boolean): PublicServerKeyConfig {
  if (authorized || !isServerPinConfigured()) {
    return getServerKeyConfig();
  }
  return { fal: false, hf: false, together: false, openai: false, gemini: false };
}
