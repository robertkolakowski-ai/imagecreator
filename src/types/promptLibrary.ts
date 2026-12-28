import type {
  AspectRatioId,
  GenreId,
  LensPresetId,
  LightingPresetId,
  QualityTierId,
  SpecialistModelId,
} from '@agents/types';

export type PromptMediaType = 'image' | 'video';
export type PromptDifficulty = 'enkel' | 'middels' | 'avansert';
export type PromptStatus = 'active' | 'draft';

export interface PromptVariable {
  key: string;
  labelNo: string;
  labelEn: string;
  exampleNo: string;
  exampleEn: string;
}

export interface PromptCatalogItem {
  id: string;
  mediaType: PromptMediaType;
  categoryId: string;
  categoryNo: string;
  categoryEn: string;
  subcategoryNo: string;
  subcategoryEn: string;
  titleNo: string;
  titleEn: string;
  promptNo: string;
  promptEn: string;
  negativePromptNo?: string;
  negativePromptEn?: string;
  tagsNo: string[];
  tagsEn: string[];
  useCasesNo: string[];
  useCasesEn: string[];
  genre: GenreId;
  recommendedTier?: QualityTierId;
  aspectRatio?: AspectRatioId;
  lens?: LensPresetId;
  lighting?: LightingPresetId;
  specialistModel?: SpecialistModelId;
  difficulty: PromptDifficulty;
  variables?: PromptVariable[];
  notesNo?: string;
  notesEn?: string;
  /** Optional image specific to this prompt; category illustration is used otherwise. */
  previewImageUrl?: string;
  status: PromptStatus;
}

export interface PromptCategoryMeta {
  id: string;
  labelNo: string;
  labelEn: string;
  mediaType: PromptMediaType;
  /** Antall ideer i kategorien. */
  count: number;
}
