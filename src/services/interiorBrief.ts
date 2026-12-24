export const INTERIOR_FIELDS = [
  { key: 'room', label: 'Romtype', options: ['Stue', 'Kjøkken', 'Soverom', 'Bad', 'Hjemmekontor'] },
  { key: 'style', label: 'Stil', options: ['Skandinavisk', 'Japandi', 'Retro', 'Industriell', 'Rustikk', 'Moderne'] },
  { key: 'palette', label: 'Fargepalett', options: ['Varme jordfarger', 'Kjølige toner', 'Dempede naturfarger', 'Fargerik'] },
  { key: 'materials', label: 'Materialer', options: ['Eik og lin', 'Valnøtt og ull', 'Naturstein og tre', 'Metall og betong'] },
  { key: 'light', label: 'Lys', options: ['Mykt dagslys', 'Morgenlys', 'Varmt kveldslys', 'Blåtime'] },
  { key: 'framing', label: 'Utsnitt', options: ['Romoversikt', 'Øyehøyde', 'Detaljutsnitt'] },
] as const;

export type InteriorField = typeof INTERIOR_FIELDS[number]['key'];
export type InteriorChoices = Record<InteriorField, string>;
export const EMPTY_INTERIOR_CHOICES: InteriorChoices = { room: '', style: '', palette: '', materials: '', light: '', framing: '' };

/** Bare eksplisitte valg blir med; ingen skjulte stil- eller lysstandarder. */
export function buildInteriorBrief(choices: InteriorChoices): string {
  const parts = INTERIOR_FIELDS.filter(({ key }) => choices[key].trim()).map(({ label, key }) => `${label}: ${choices[key].trim()}`);
  return parts.length ? `Interiørfoto. ${parts.join('. ')}.` : '';
}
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
  palette?: string;
  materials?: string;
  light?: string;
  framing?: string;
}

/** Build a transparent brief; constraints are instructions, not guarantees. */
export function buildInteriorPrompt(b: InteriorBrief, hasPhoto = true): string {
  return [
    hasPhoto ? 'Lag et fotorealistisk interiørforslag basert på det opplastede rombildet.' : 'Lag et fotorealistisk interiørfoto.',
    hasPhoto && 'Behold rommets planløsning, vinduer, dører og perspektiv med mindre annet er ønsket.',
    `Romtype: ${b.room}. Stil: ${b.style}.`,
    `Endringsnivå: ${b.intensity}. Konsept: ${b.concept}.`,
    b.wishes.trim() && `Brukerens ønsker: ${b.wishes.trim()}.`,
    b.palette?.trim() && `Fargepalett: ${b.palette.trim()}.`,
    b.materials?.trim() && `Materialer: ${b.materials.trim()}.`,
    b.light?.trim() && `Lys: ${b.light.trim()}.`,
    b.framing?.trim() && `Utsnitt: ${b.framing.trim()}.`,
    b.keep.trim() && `Dette skal bevares: ${b.keep.trim()}.`,
    b.colors.trim() && `Ønskede farger og materialer: ${b.colors.trim()}.`,
    b.budget.trim() && `Budsjettramme for planlegging: ${b.budget.trim()}.`,
    b.dimensions.trim() && `Oppgitte mål, kun som veiledning: ${b.dimensions.trim()}.`,
    'Vis et realistisk møblert rom med naturlige materialer og belysning.',
  ].filter(Boolean).join(' ');
}

/** Kjenner igjen interiørbilder på beskrivelsen, siden de lagres med sjangeren arkitektur. */
export function isInteriorPrompt(prompt: string): boolean {
  return /interiør|interior/i.test(prompt);
}
