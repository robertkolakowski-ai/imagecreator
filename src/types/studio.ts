import {
  AspectRatioId,
  GenreId,
  LensPresetId,
  LightingPresetId,
  ProviderId,
  QualityTierId,
  SpecialistModelId,
  StudioGraphExecutionResult,
} from '@agents/types';

export type MainTabId =
  | 'overview'
  | 'studio'
  | 'linkedin'
  | 'video'
  | 'prompts'
  | 'interior'
  | 'guide'
  | 'graph'
  | 'darkroom'
  | 'gallery'
  | 'economy';

export interface DarkroomAdjustments {
  lutId: string;
  exposure: number; // -50 to +50
  contrast: number; // -50 to +50
  saturation: number; // -50 to +50
  warmth: number; // -50 to +50
  vignette: number; // 0 to 100
  grain: number; // 0 to 100
  sharpness: number; // 0 to 100
  overlayText: string;
  overlayPosition: 'bottom-left' | 'center' | 'bottom-center' | 'top-left';
  upscaleFactor: 1 | 2 | 4;
}

export const DEFAULT_DARKROOM: DarkroomAdjustments = {
  lutId: 'neutral',
  exposure: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  vignette: 0,
  grain: 0,
  sharpness: 12,
  overlayText: '',
  overlayPosition: 'bottom-left',
  upscaleFactor: 1,
};

export interface StudioImageItem {
  id: string;
  title: string;
  promptNo: string;
  masterPrompt: string;
  negativePrompt: string;
  imageUrl: string;
  compareBeforeUrl?: string;
  /** Innstillinger fra genereringen; nøkler og leverandør lagres ikke her. */
  generationSettings?: {
    negativePrompt: string;
    specialistModel: SpecialistModelId;
    magicPrompt: boolean;
    creativity: number;
    batchCount: number;
    seedLocked: boolean;
    hasReferenceImage: boolean;
  };
  videoUrl?: string;
  genre: GenreId;
  qualityTier: QualityTierId;
  aspectRatio: AspectRatioId;
  width: number;
  height: number;
  lens: LensPresetId;
  lighting: LightingPresetId;
  seed: number;
  costNok: number;
  costOre: number;
  modelLabel: string;
  providerUsed: string;
  createdAt: string;
  isFavorite: boolean;
  isShowcasePreset?: boolean;
  upscaled4k?: boolean;
  graphTrace: StudioGraphExecutionResult;
  darkroom?: DarkroomAdjustments;
  projectId?: string;
}

export interface ProjectSpec {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface StyleDna {
  id: string;
  name: string;
  referenceImageDataUrl: string;
  locked: boolean;
}

export interface SharedLinkData {
  v: 1;
  title: string;
  promptNo: string;
  masterPrompt: string;
  imageUrl: string;
  genre: GenreId;
  qualityTier: QualityTierId;
  aspectRatio: AspectRatioId;
  lens: LensPresetId;
  lighting: LightingPresetId;
  seed: number;
  modelLabel: string;
}

export interface ProviderApiKeys {
  activeProvider: ProviderId;
  falKey: string;
  hfToken: string;
  togetherKey: string;
  openaiKey: string;
  geminiKey: string;
  accessPin?: string;
}

export interface StudioRecipe {
  id: string;
  name: string;
  prompt: string;
  negativePrompt?: string;
  genre: GenreId;
  qualityTier: QualityTierId;
  aspectRatio: AspectRatioId;
  lens: LensPresetId;
  lighting: LightingPresetId;
  specialistModel: SpecialistModelId;
  creativity: number;
  isBuiltIn?: boolean;
}

export interface LutPreset {
  id: string;
  label: string;
  subtitle: string;
  cssFilter: string;
  warmthShift: number;
  tintOverlay: string;
}

export const LUT_PRESETS: LutPreset[] = [
  {
    id: 'neutral',
    label: 'Original Master',
    subtitle: 'Ubehandlet råbilde fra AI-motoren',
    cssFilter: 'none',
    warmthShift: 0,
    tintOverlay: 'transparent',
  },
  {
    id: 'portra-400',
    label: 'Kodak Portra 400',
    subtitle: 'Varme hudtoner og organisk analog filmfølelse',
    cssFilter: 'contrast(1.04) saturate(1.08) sepia(0.08) brightness(1.02)',
    warmthShift: 8,
    tintOverlay: 'rgba(251, 191, 36, 0.04)',
  },
  {
    id: 'nordic-mist',
    label: 'Nordisk Skumring',
    subtitle: 'Kjølig skandinavisk dybde og dype blågrå skygger',
    cssFilter: 'contrast(1.08) saturate(0.92) hue-rotate(-4deg)',
    warmthShift: -10,
    tintOverlay: 'rgba(56, 189, 248, 0.05)',
  },
  {
    id: 'crisp-commercial',
    label: 'Kommersiell Studio',
    subtitle: 'Sylskarp mikro-kontrast for produkt og reklame',
    cssFilter: 'contrast(1.12) saturate(1.1) brightness(1.02)',
    warmthShift: 2,
    tintOverlay: 'transparent',
  },
  {
    id: 'cinema-teal-orange',
    label: 'Kino Blockbuster',
    subtitle: 'Klassisk 35mm filmgradering med gyllen glød',
    cssFilter: 'contrast(1.14) saturate(1.12) sepia(0.06)',
    warmthShift: 6,
    tintOverlay: 'rgba(14, 116, 144, 0.06)',
  },
  {
    id: 'leica-monochrom',
    label: 'Leica Monochrom',
    subtitle: 'Tidløs høy-kontrast sølvgelatin sort-hvitt',
    cssFilter: 'grayscale(1) contrast(1.22) brightness(1.02)',
    warmthShift: 0,
    tintOverlay: 'transparent',
  },
  {
    id: 'warm-atelier',
    label: 'Varmt Kunstgalleri',
    subtitle: 'Myk papirvarme for akvarell og illustrasjon',
    cssFilter: 'contrast(1.03) saturate(1.06) sepia(0.11)',
    warmthShift: 12,
    tintOverlay: 'rgba(245, 158, 11, 0.05)',
  },
  {
    id: 'vivid-cinema',
    label: 'Vivid 3D / Anime',
    subtitle: 'Rik fargemetning og lysende høylys',
    cssFilter: 'contrast(1.09) saturate(1.22) brightness(1.03)',
    warmthShift: 3,
    tintOverlay: 'rgba(139, 92, 246, 0.04)',
  },
];
