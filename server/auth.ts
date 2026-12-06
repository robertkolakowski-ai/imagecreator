/**
 * Valgfri PIN-/tilgangskodebeskyttelse (STUDIO_ACCESS_CODE) for offentlige Vercel/VPS-sider.
 * Hvis STUDIO_ACCESS_CODE er satt i miljøvariabler på serveren, låses serverens betalte
 * API-nøkler (FAL_KEY, OPENAI_API_KEY, osv.) kun opp når brukeren oppgir riktig kode.
 * Uten kode fungerer appen fortsatt trygt i 0 kr Gratis-modus!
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
