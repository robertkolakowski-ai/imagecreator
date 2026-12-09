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

export { PROMPT_CATEGORIES } from './categories';
export * from './helpers';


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

