import { DEFAULT_DARKROOM } from '../../types/studio';

export type DarkroomToolTab = 'grade' | 'inpaint' | 'cutout';
export type ExportFormat = 'image/png' | 'image/jpeg' | 'image/webp';

/** Ren startstate: Original Master, alle spaker på 0. */
export const CLEAN_DARKROOM = { ...DEFAULT_DARKROOM, lutId: 'neutral', sharpness: 0 };

export const INPAINT_SUGGESTIONS = [
  'Fjern dette objektet helt naturlig og fyll inn bakgrunnen sømløst',
  'Bytt klær i det malte området til en mørk marineblå dressjakke',
  'Fjern lysrefleks i brilleglassene',
  'Legg til stilrene solbriller',
  'Gjør bakgrunnen her mer rolig og uskarp',
];
