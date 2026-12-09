import type { PromptCatalogItem } from '../../types/promptLibrary';

export const CATEGORY_PREVIEW_FILES: Record<string, string> = {
  portrait: 'portrait.jpg',
  product: 'product.jpg',
  architecture: 'architecture.jpg',
  food: 'food.jpg',
  fashion: 'fashion.jpg',
  nature: 'nature.jpg',
  city: 'city.jpg',
  illustration: 'illustration.jpg',
  cinematic: 'video-cinematic.jpg',
  commercial: 'video-commercial.jpg',
  social: 'social.jpg',
  natureTravel: 'natureTravel.jpg',
  animation: 'animation.jpg',
};

export function getCategoryPreviewPath(categoryId: string): string | undefined {
  const file = CATEGORY_PREVIEW_FILES[categoryId];
  return file ? `prompt-previews/categories/${file}` : undefined;
}

// Only list curated, existing files; the remaining prompts use their category image.
export const PROMPT_PREVIEW_IDS = [
  'img-portrait-linkedin-001', 'img-portrait-linkedin-002',
  'img-portrait-linkedin-003', 'img-portrait-linkedin-004',
  'img-portrait-linkedin-005', 'img-portrait-outdoor-006',
  'img-portrait-outdoor-007',
] as const;
const previewIds = new Set<string>(PROMPT_PREVIEW_IDS);

export function hasIndividualPreview(item: PromptCatalogItem): boolean {
  return Boolean(item.previewImageUrl || previewIds.has(item.id));
}

export function getPromptPreviewPath(item: PromptCatalogItem): string | undefined {
  return item.previewImageUrl || (previewIds.has(item.id)
    ? `prompt-previews/items/${item.id}.jpg`
    : getCategoryPreviewPath(item.categoryId));
}
