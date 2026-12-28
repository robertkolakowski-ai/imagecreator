import type { MainTabId } from '../types/studio';

export type Section = 'create' | 'images' | 'me';

export interface Task {
  id: MainTabId;
  label: string;
  hint: string;
  image: string;
}

/** Oppgavene på startsiden, i samme rekkefølge som på linjen under menyen på PC. */
export const TASKS: Task[] = [
  { id: 'studio', label: 'Lag et nytt bilde', hint: 'Beskriv det med egne ord', image: '/showcase/nordic-architecture-start.webp' },
  { id: 'darkroom', label: 'Endre et bilde', hint: 'Bytt bakgrunn, fjern noe eller juster lyset', image: '/showcase/luxury-product-liten.webp' },
  { id: 'restore', label: 'Restaurer et gammelt bilde', hint: 'Fjern gjenskinn, flekker og falming', image: '/showcase/gammelt-bilde-liten.webp' },
  { id: 'linkedin', label: 'Profilbilde', hint: 'Til LinkedIn og CV', image: '/showcase/nordic-portrait-liten.webp' },
  { id: 'interior', label: 'Interiør', hint: 'Se rommet ditt i en ny stil', image: '/showcase/nordic-watercolor-art-liten.webp' },
  { id: 'video', label: 'Video', hint: 'Gi et bilde bevegelse', image: '/showcase/trollstigen-car-liten.webp' },
];

export const TITLES: Record<MainTabId, string> = {
  start: 'Lag',
  studio: 'Lag et nytt bilde',
  darkroom: 'Endre et bilde',
  restore: 'Restaurer et gammelt bilde',
  linkedin: 'Profilbilde',
  interior: 'Interiør',
  video: 'Video',
  prompts: 'Finn en idé',
  gallery: 'Bilder',
  me: 'Meg',
  help: 'Hjelp',
  usage: 'Forbruk',
  economy: 'Nøkler og kode',
  guide: 'AI-modellene',
  overview: 'Full veiledning',
  graph: 'Slik virker appen',
  trial: 'Prøven',
};

/** Sidene under «Meg». De fem siste er for viderekomne. */
export const ME_PAGES: MainTabId[] = ['help', 'usage', 'economy', 'guide', 'overview', 'graph', 'trial'];

export const SECTIONS: Array<{ id: Section; label: string; home: MainTabId }> = [
  { id: 'create', label: 'Lag', home: 'start' },
  { id: 'images', label: 'Bilder', home: 'gallery' },
  { id: 'me', label: 'Meg', home: 'me' },
];

export function sectionOf(tab: MainTabId): Section {
  if (tab === 'gallery') return 'images';
  return tab === 'me' || ME_PAGES.includes(tab) ? 'me' : 'create';
}

/** Siden pilen øverst går til, eller null på de tre hovedsidene. */
export function parentOf(tab: MainTabId): MainTabId | null {
  const home = SECTIONS.find((s) => s.id === sectionOf(tab))!.home;
  if (tab === home) return null;
  return tab === 'prompts' ? 'studio' : home;
}
