import type {
  PromptCatalogItem,
  PromptCategoryMeta,
  PromptMediaType,
} from '../../types/promptLibrary';
import { architecturePrompts } from './image/architecture';
import { interiorPrompts } from './image/interior';
import { cityPrompts } from './image/city';
import { fashionPrompts } from './image/fashion';
import { foodPrompts } from './image/food';
import { illustrationPrompts } from './image/illustration';
import { naturePrompts } from './image/nature';
import { portraitPrompts } from './image/portrait';
import { productPrompts } from './image/product';
import { animationVideoPrompts } from './video/animation';
import { cinematicVideoPrompts } from './video/cinematic';
import { commercialVideoPrompts } from './video/commercial';
import { natureTravelVideoPrompts } from './video/natureTravel';
import { socialVideoPrompts } from './video/social';

export * from './search';

export const IMAGE_PROMPTS: PromptCatalogItem[] = [
  ...portraitPrompts,
  ...productPrompts,
  ...architecturePrompts,
  ...interiorPrompts,
  ...foodPrompts,
  ...fashionPrompts,
  ...naturePrompts,
  ...cityPrompts,
  ...illustrationPrompts,
];

export const VIDEO_PROMPTS: PromptCatalogItem[] = [
  ...cinematicVideoPrompts,
  ...commercialVideoPrompts,
  ...socialVideoPrompts,
  ...natureTravelVideoPrompts,
  ...animationVideoPrompts,
];

/** Komplett bibliotek – kuraterte prompter for bilde og video. */
export const PROMPT_LIBRARY: PromptCatalogItem[] = [
  ...IMAGE_PROMPTS,
  ...VIDEO_PROMPTS,
];

export const PROMPT_LIBRARY_STATS = {
  total: PROMPT_LIBRARY.length,
  image: IMAGE_PROMPTS.length,
  video: VIDEO_PROMPTS.length,
} as const;

/**
 * Kategorier i logisk rekkefølge for UI.
 * For å legge til en ny kategori: legg til fil under image/ eller video/,
 * importer den over, legg til i IMAGE_PROMPTS/VIDEO_PROMPTS og legg til
 * én linje her. Ingenting annet trenger å endres.
 */
export const PROMPT_CATEGORIES: PromptCategoryMeta[] = [
  { id: 'portrait', labelNo: 'Portrett', labelEn: 'Portrait', mediaType: 'image' },
  { id: 'product', labelNo: 'Produkt', labelEn: 'Product', mediaType: 'image' },
  { id: 'architecture', labelNo: 'Arkitektur', labelEn: 'Architecture', mediaType: 'image' },
  { id: 'food', labelNo: 'Mat', labelEn: 'Food', mediaType: 'image' },
  { id: 'fashion', labelNo: 'Mote', labelEn: 'Fashion', mediaType: 'image' },
  { id: 'nature', labelNo: 'Natur', labelEn: 'Nature', mediaType: 'image' },
  { id: 'city', labelNo: 'By', labelEn: 'City', mediaType: 'image' },
  { id: 'illustration', labelNo: 'Illustrasjon', labelEn: 'Illustration', mediaType: 'image' },
  { id: 'cinematic', labelNo: 'Kino / film', labelEn: 'Cinematic', mediaType: 'video' },
  { id: 'commercial', labelNo: 'Reklame', labelEn: 'Commercial', mediaType: 'video' },
  { id: 'social', labelNo: 'Sosiale medier', labelEn: 'Social media', mediaType: 'video' },
  { id: 'natureTravel', labelNo: 'Natur & reise', labelEn: 'Nature & travel', mediaType: 'video' },
  { id: 'animation', labelNo: 'Animasjon', labelEn: 'Animation', mediaType: 'video' },
];

export function getPromptById(id: string): PromptCatalogItem | undefined {
  return PROMPT_LIBRARY.find((p) => p.id === id);
}

export function getPromptsByCategory(
  categoryId: string,
  mediaType?: PromptMediaType | 'all'
): PromptCatalogItem[] {
  return PROMPT_LIBRARY.filter(
    (p) =>
      p.categoryId === categoryId &&
      (mediaType === undefined || mediaType === 'all' || p.mediaType === mediaType)
  );
}

export function getCategoryCount(categoryId: string): number {
  return PROMPT_LIBRARY.filter((p) => p.categoryId === categoryId).length;
}

/** Norsk variabelnøkkel -> engelsk placeholder i promptEn (og omvendt). */
const PLACEHOLDER_ALIASES: Record<string, string[]> = {
  person: ['person'],
  produkt: ['product'],
  produktet: ['product'],
  farge: ['color', 'colour'],
  antrekk: ['outfit'],
  rett: ['dish'],
  drikke: ['drink'],
  plagg: ['garment'],
  by: ['city'],
  sted: ['place'],
  motiv: ['subject', 'motif'],
  tema: ['topic'],
  tekst: ['text'],
  merke: ['brand'],
  blomst: ['flower'],
  dyr: ['animal'],
  par: ['couple'],
  miljo: ['environment'],
  miljø: ['environment'],
  scene: ['scene'],
  bil: ['car'],
  hus: ['house'],
  tilbehor: ['accessory'],
  tilbehør: ['accessory'],
  ingrediens: ['ingredient'],
  utstyr: ['equipment'],
  dans: ['dance'],
  antall: ['count'],
  verktoy: ['tool'],
  verktøy: ['tool'],
  event: ['event'],
  artist: ['artist'],
  barn: ['child'],
  farge1: ['color1'],
  farge2: ['color2'],
  bakgrunn: ['background'],
};

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Fyller inn [variabler] i prompten.
 * - Bruker brukerens verdi hvis den er fylt ut, ellers eksempelet fra variabelen.
 * - Erstatter både norsk og engelsk placeholder-form (f.eks. [produkt] og [product]).
 */
export function applyPromptVariables(
  item: PromptCatalogItem,
  values: Record<string, string>,
  lang: 'no' | 'en' = 'no'
): string {
  let result = lang === 'no' ? item.promptNo : item.promptEn;
  const vars = item.variables || [];
  for (const v of vars) {
    const raw = (values[v.key] ?? '').trim();
    const replacement = raw || (lang === 'no' ? v.exampleNo : v.exampleEn);
    const aliases = new Set<string>([v.key, ...(PLACEHOLDER_ALIASES[v.key] || [])]);
    // Legg også til engelsk label som ett ord hvis mulig (f.eks. "Product" -> "product")
    const enWord = v.labelEn.trim().toLowerCase().split(/\s+/)[0];
    if (enWord) aliases.add(enWord);
    for (const alias of aliases) {
      const re = new RegExp(`\\[${escapeRegExp(alias)}\\]`, 'gi');
      result = result.replace(re, replacement);
    }
  }
  return result;
}

export function getFilledNegativePrompt(
  item: PromptCatalogItem,
  lang: 'no' | 'en' = 'no'
): string {
  return (lang === 'no' ? item.negativePromptNo : item.negativePromptEn) || '';
}

export interface StudioPatch {
  prompt: string;
  negativePrompt: string;
  genre: PromptCatalogItem['genre'];
  qualityTier: NonNullable<PromptCatalogItem['recommendedTier']>;
  aspectRatio: NonNullable<PromptCatalogItem['aspectRatio']>;
  lens: NonNullable<PromptCatalogItem['lens']>;
  lighting: NonNullable<PromptCatalogItem['lighting']>;
  specialistModel: NonNullable<PromptCatalogItem['specialistModel']>;
}

/** Lager et komplett Studio-form-patch fra en bibliotekprompt. */
export function toStudioPatch(
  item: PromptCatalogItem,
  values: Record<string, string> = {},
  lang: 'no' | 'en' = 'no'
): StudioPatch {
  return {
    prompt: applyPromptVariables(item, values, lang),
    negativePrompt: getFilledNegativePrompt(item, lang),
    genre: item.genre,
    qualityTier: item.recommendedTier || 'studio_hd',
    aspectRatio: item.aspectRatio || '16:9',
    lens: item.lens || 'auto',
    lighting: item.lighting || 'auto',
    specialistModel: item.specialistModel || 'auto',
  };
}

/** Lager videoprompt-tekst fra en bibliotekprompt. */
export function toVideoPrompt(
  item: PromptCatalogItem,
  values: Record<string, string> = {},
  lang: 'no' | 'en' = 'no'
): string {
  return applyPromptVariables(item, values, lang);
}
