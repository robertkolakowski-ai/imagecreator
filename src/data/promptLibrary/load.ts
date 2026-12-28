import type { PromptCatalogItem } from '../../types/promptLibrary';

const LOADERS: Record<string, () => Promise<PromptCatalogItem[]>> = {
  portrait: () => import('./image/portrait').then((m) => m.portraitPrompts),
  product: () => import('./image/product').then((m) => m.productPrompts),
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

/** Henter ideene i én kategori. Nettleseren husker dem etter første gang. */
export const loadPromptCategory = (categoryId: string): Promise<PromptCatalogItem[]> => LOADERS[categoryId]();
