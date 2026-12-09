import type { PromptCatalogItem } from '../../types/promptLibrary';

/**
 * Lazy-lasting av promptkategorier. Hver kategori er en egen chunk
 * (dynamic import), slik at PromptLibraryView ikke drar med seg alle 305 prompter
 * i hovedbunten. Bruk index.ts for synkron tilgang (tester m.m.).
 */
export const CATEGORY_LOADERS: Record<string, () => Promise<PromptCatalogItem[]>> = {
  portrait: () => import('./image/portrait').then((m) => m.portraitPrompts),
  product: () => import('./image/product').then((m) => m.productPrompts),
  // Interiør-prompter har categoryId 'architecture' og lastes sammen med den
  architecture: () =>
    Promise.all([import('./image/architecture'), import('./image/interior')]).then(([a, i]) => [
      ...a.architecturePrompts,
      ...i.interiorPrompts,
    ]),
  food: () => import('./image/food').then((m) => m.foodPrompts),
  fashion: () => import('./image/fashion').then((m) => m.fashionPrompts),
  nature: () => import('./image/nature').then((m) => m.naturePrompts),
  city: () => import('./image/city').then((m) => m.cityPrompts),
  illustration: () => import('./image/illustration').then((m) => m.illustrationPrompts),
  cinematic: () => import('./video/cinematic').then((m) => m.cinematicVideoPrompts),
  commercial: () => import('./video/commercial').then((m) => m.commercialVideoPrompts),
  social: () => import('./video/social').then((m) => m.socialVideoPrompts),
  natureTravel: () => import('./video/natureTravel').then((m) => m.natureTravelVideoPrompts),
  animation: () => import('./video/animation').then((m) => m.animationVideoPrompts),
};

const cache = new Map<string, Promise<PromptCatalogItem[]>>();

export function loadCategoryPrompts(categoryId: string): Promise<PromptCatalogItem[]> {
  let p = cache.get(categoryId);
  if (!p) {
    const loader = CATEGORY_LOADERS[categoryId];
    p = loader ? loader() : Promise.resolve([]);
    cache.set(categoryId, p);
  }
  return p;
}
