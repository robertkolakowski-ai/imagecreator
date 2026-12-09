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
  'img-portrait-outdoor-007', 'img-portrait-outdoor-008',
  'img-portrait-studio-009', 'img-portrait-studio-010',
  'img-portrait-lifestyle-011', 'img-portrait-lifestyle-012',
  'img-portrait-editorial-013', 'img-portrait-editorial-014',
  'img-portrait-fitness-015', 'img-portrait-beauty-016',
  'img-portrait-family-017', 'img-portrait-corporate-018',
  'img-portrait-creative-019', 'img-portrait-chef-020',
  'img-portrait-doctor-021', 'img-portrait-teacher-022',
  'img-portrait-couple-023', 'img-portrait-senior-024',
  'img-portrait-child-025', 'img-portrait-street-026',
  'img-portrait-music-027',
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
