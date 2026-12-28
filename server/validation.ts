/**
 * Enkel kontroll av det som sendes til serveren. Den ser bare på form og størrelse, ikke på
 * hvilke modeller eller valg som finnes, så gyldige forespørsler slipper alltid gjennom.
 * Gir null når alt er i orden, ellers en feilmelding som sendes tilbake med HTTP 400.
 */
export const MAX_TEXT_CHARS = 20_000;
export const MAX_IMAGE_CHARS = 12_000_000;
export const MAX_DIMENSION = 8192;
const MAX_DEPTH = 5;
const MAX_ITEMS = 200;

const isImageField = (name: string) => /image|photo|mask/i.test(name);

function check(value: unknown, name: string, depth: number): string | null {
  if (typeof value === 'string') {
    const max = isImageField(name) ? MAX_IMAGE_CHARS : MAX_TEXT_CHARS;
    return value.length > max ? `«${name}» er for stort.` : null;
  }
  if (typeof value === 'number') return Number.isFinite(value) ? null : `«${name}» må være et tall.`;
  if (value === null || typeof value !== 'object') return null;
  if (depth >= MAX_DEPTH) return 'Forespørselen er for dypt nestet.';
  const entries: Array<[string, unknown]> = Array.isArray(value)
    ? value.map((item) => [name, item])
    : Object.entries(value);
  if (entries.length > MAX_ITEMS) return `«${name}» har for mange deler.`;
  for (const [key, item] of entries) {
    const problem = check(item, key, depth + 1);
    if (problem) return problem;
  }
  return null;
}

export function validateRequestBody(body: unknown): string | null {
  if (body === undefined || body === null) return null;
  if (typeof body !== 'object' || Array.isArray(body)) return 'Ugyldig forespørsel.';
  const problem = check(body, 'forespørselen', 0);
  if (problem) return problem;
  for (const side of ['width', 'height'] as const) {
    const raw = (body as Record<string, unknown>)[side];
    if (raw === undefined || raw === null || raw === '') continue;
    const size = Number(raw);
    if (!Number.isFinite(size) || size < 1 || size > MAX_DIMENSION) return 'Ugyldig bildestørrelse.';
  }
  return null;
}
