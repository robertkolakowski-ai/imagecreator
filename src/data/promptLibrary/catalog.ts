import type { PromptCatalogItem, PromptCategoryMeta, PromptMediaType } from '../../types/promptLibrary';

/**
 * Kategorier i logisk rekkefølge for UI. Ligger for seg, så siden kan vises før ideene er hentet.
 * For å legge til en ny kategori: legg til fil under image/ eller video/, legg den til i
 * IMAGE_PROMPTS/VIDEO_PROMPTS i index.ts og i LOADERS i load.ts, og legg til én linje her.
 */
export const PROMPT_CATEGORIES: PromptCategoryMeta[] = [
  { id: 'portrait', labelNo: 'Portrett', labelEn: 'Portrait', mediaType: 'image', count: 30 },
  { id: 'product', labelNo: 'Produkt', labelEn: 'Product', mediaType: 'image', count: 30 },
  { id: 'architecture', labelNo: 'Arkitektur', labelEn: 'Architecture', mediaType: 'image', count: 30 },
  { id: 'food', labelNo: 'Mat', labelEn: 'Food', mediaType: 'image', count: 20 },
  { id: 'fashion', labelNo: 'Mote', labelEn: 'Fashion', mediaType: 'image', count: 20 },
  { id: 'nature', labelNo: 'Natur', labelEn: 'Nature', mediaType: 'image', count: 20 },
  { id: 'city', labelNo: 'By', labelEn: 'City', mediaType: 'image', count: 15 },
  { id: 'illustration', labelNo: 'Illustrasjon', labelEn: 'Illustration', mediaType: 'image', count: 20 },
  { id: 'cinematic', labelNo: 'Kino / film', labelEn: 'Cinematic', mediaType: 'video', count: 30 },
  { id: 'commercial', labelNo: 'Reklame', labelEn: 'Commercial', mediaType: 'video', count: 25 },
  { id: 'social', labelNo: 'Sosiale medier', labelEn: 'Social media', mediaType: 'video', count: 25 },
  { id: 'natureTravel', labelNo: 'Natur & reise', labelEn: 'Nature & travel', mediaType: 'video', count: 20 },
  { id: 'animation', labelNo: 'Animasjon', labelEn: 'Animation', mediaType: 'video', count: 20 },
];

/** Sjangrene som er i bruk. */
export const PROMPT_GENRES = ['anime', 'architecture', 'design_logo', 'illustration', 'landscape', 'photorealism', 'portrait', 'product', 'stylized3d'];

const countOf = (mediaType: PromptMediaType) =>
  PROMPT_CATEGORIES.reduce((sum, c) => sum + (c.mediaType === mediaType ? c.count : 0), 0);

export const PROMPT_LIBRARY_STATS = {
  total: countOf('image') + countOf('video'),
  image: countOf('image'),
  video: countOf('video'),
} as const;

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
