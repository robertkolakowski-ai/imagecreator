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
  'img-portrait-music-027', 'img-portrait-sport-028',
  'img-portrait-travel-029', 'img-portrait-minimal-030',
  'img-product-studio-001', 'img-product-studio-002',
  'img-product-studio-003', 'img-product-studio-004',
  'img-product-studio-005', 'img-product-lifestyle-006',
  'img-product-lifestyle-007', 'img-product-lifestyle-008',
  'img-product-food-009', 'img-product-food-010',
  'img-product-tech-011', 'img-product-tech-012',
  'img-product-jewelry-013', 'img-product-jewelry-014',
  'img-product-furniture-015', 'img-product-furniture-016',
  'img-product-beauty-017', 'img-product-beauty-018',
  'img-product-fashion-019', 'img-product-fashion-020',
  'img-product-home-021', 'img-product-home-022',
  'img-product-drink-023', 'img-product-drink-024',
  'img-product-pet-025', 'img-product-kids-026',
  'img-product-sport-027', 'img-product-office-028',
  'img-product-sustainable-029', 'img-product-seasonal-030',
  'img-arch-interior-001', 'img-arch-interior-002',
  'img-arch-interior-003', 'img-arch-interior-004',
  'img-arch-interior-005', 'img-arch-exterior-006',
  'img-arch-exterior-007', 'img-arch-exterior-008',
  'img-arch-exterior-009', 'img-arch-exterior-010',
  'img-arch-detail-011', 'img-arch-detail-012', 'img-arch-detail-013',
  'img-arch-commercial-014', 'img-arch-commercial-015',
  'img-arch-commercial-016', 'img-arch-hotel-017',
  'img-arch-hotel-018', 'img-arch-realestate-019', 'img-arch-realestate-020',
  'img-arch-sustainable-021', 'img-arch-sustainable-022',
  'img-arch-heritage-023', 'img-arch-heritage-024', 'img-arch-night-025',
  'img-food-main-001', 'img-food-main-002', 'img-food-main-003',
  'img-food-main-004', 'img-food-main-005', 'img-food-breakfast-006',
  'img-food-breakfast-007', 'img-food-dessert-008', 'img-food-dessert-009',
  'img-food-drink-010', 'img-food-drink-011', 'img-food-baking-012',
  'img-food-baking-013', 'img-food-seafood-014', 'img-food-seafood-015',
  'img-food-meat-016', 'img-food-vegan-017', 'img-food-street-018',
  'img-food-coffee-019', 'img-food-seasonal-020',
  'img-fashion-editorial-001', 'img-fashion-editorial-002',
  'img-fashion-editorial-003', 'img-fashion-street-004',
  'img-fashion-street-005', 'img-fashion-street-006',
  'img-fashion-beauty-007', 'img-fashion-beauty-008',
  'img-fashion-accessories-009', 'img-fashion-accessories-010',
  'img-fashion-seasonal-011', 'img-fashion-seasonal-012',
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
  'img-portrait-music-027', 'img-portrait-sport-028',
  'img-portrait-travel-029', 'img-portrait-minimal-030',
  'img-product-studio-001', 'img-product-studio-002',
  'img-product-studio-003', 'img-product-studio-004',
  'img-product-studio-005', 'img-product-lifestyle-006',
  'img-product-lifestyle-007', 'img-product-lifestyle-008',
  'img-product-food-009', 'img-product-food-010',
  'img-product-tech-011', 'img-product-tech-012',
  'img-product-jewelry-013', 'img-product-jewelry-014',
  'img-product-furniture-015', 'img-product-furniture-016',
  'img-product-beauty-017', 'img-product-beauty-018',
  'img-product-fashion-019', 'img-product-fashion-020',
  'img-product-home-021', 'img-product-home-022',
  'img-product-drink-023', 'img-product-drink-024',
  'img-product-pet-025', 'img-product-kids-026',
  'img-product-sport-027', 'img-product-office-028',
  'img-product-sustainable-029', 'img-product-seasonal-030',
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
