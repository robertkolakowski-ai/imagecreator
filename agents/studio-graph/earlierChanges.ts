/** Tekster som ikke gir mening uten endringen før: «litt mindre», «gjør den rød», «ta bort det». */
const NEEDS_EARLIER_RE =
  /(?<!\p{L})(?:den|det|de|dem|denne|dette|disse|samme|begge|it|that|them)(?!\p{L})(?!\s+(?:er|som|store?|lille|små|gamle|nye|røde?|blå|grønne?|gule?|hvite?|svarte?|øverste|nederste|venstre|høyre|andre|første|siste)(?!\p{L}))|^(?:nei,?\s+|ja,?\s+|men\s+|og\s+)?(?:(?:litt|mye|enda|ganske|enda\s+litt)\s+)?(?:mer|meir|mindre|sterkere|svakere|for\s+(?:mye|lite)|ikke\s+så\s+(?:mye|sterkt)|\p{L}+ere)(?:\s+(?:enn\s+det|nå|takk))*[\s.!]*$/iu;

/** Sørger for at listen utenfra er korte tekster. Bare de siste endringene betyr noe. */
export function readEarlierChanges(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((text): text is string => typeof text === 'string')
    .map((text) => text.replace(/\s+/g, ' ').trim().slice(0, 300))
    .filter(Boolean)
    .slice(-4);
}

/** Setter den forrige endringen foran teksten når teksten ikke kan forstås alene, og ingen språkmodell har tolket den. */
export function withEarlierChange(text: string, earlier: readonly string[] | undefined): string {
  const last = earlier?.at(-1);
  return last && NEEDS_EARLIER_RE.test(text.trim())
    ? `Denne endringen er allerede gjort i bildet: ${last}. Gjør nå dette med det samme: ${text}`
    : text;
}
