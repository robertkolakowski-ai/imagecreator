import type { PromptDifficulty, PromptMediaType } from '../../types/promptLibrary';

export type Lang = 'no' | 'en';
export type MediaFilter = PromptMediaType | 'all';
export type SortMode = 'relevance' | 'title' | 'difficulty';
export type Translate = (no: string, en: string) => string;

export const DIFFICULTY_LABEL: Record<PromptDifficulty, { no: string; en: string }> = {
  enkel: { no: 'Enkel', en: 'Easy' },
  middels: { no: 'Middels', en: 'Medium' },
  avansert: { no: 'Avansert', en: 'Advanced' },
};

export const DIFFICULTY_STYLE: Record<PromptDifficulty, string> = {
  enkel: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
  middels: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
  avansert: 'bg-rose-500/15 text-rose-300 border-rose-500/25',
};
