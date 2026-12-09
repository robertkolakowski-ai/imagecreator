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
