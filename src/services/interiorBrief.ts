export interface InteriorBrief {
  room: string;
  style: string;
  wishes: string;
  keep: string;
  colors: string;
  budget: string;
  intensity: string;
  dimensions: string;
  concept: string;
}

/** Build a transparent brief; constraints are instructions, not guarantees. */
export function buildInteriorPrompt(b: InteriorBrief): string {
  return [
    'Lag et fotorealistisk interiørforslag basert på det opplastede rombildet.',
    'Behold rommets planløsning, vinduer, dører og perspektiv med mindre annet er ønsket.',
    `Romtype: ${b.room}. Stil: ${b.style}.`,
    `Endringsnivå: ${b.intensity}. Konsept: ${b.concept}.`,
    `Brukerens ønsker: ${b.wishes.trim()}.`,
    b.keep.trim() && `Dette skal bevares: ${b.keep.trim()}.`,
    b.colors.trim() && `Ønskede farger og materialer: ${b.colors.trim()}.`,
    b.budget.trim() && `Budsjettramme for planlegging: ${b.budget.trim()}.`,
    b.dimensions.trim() && `Oppgitte mål, kun som veiledning: ${b.dimensions.trim()}.`,
    'Vis et realistisk møblert rom med naturlige materialer og belysning.',
  ].filter(Boolean).join(' ');
}
