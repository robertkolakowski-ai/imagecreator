import type React from 'react';
import type {
  AspectRatioId,
  GenreId,
  LensPresetId,
  LightingPresetId,
  QualityTierId,
  SpecialistModelId,
} from '@agents/types';

export interface StudioFormState {
  prompt: string;
  negativePrompt: string;
  genre: GenreId;
  qualityTier: QualityTierId;
  aspectRatio: AspectRatioId;
  lens: LensPresetId;
  lighting: LightingPresetId;
  specialistModel: SpecialistModelId;
  magicPrompt: boolean;
  seedLocked: boolean;
  seedValue: number;
  creativity: number;
  batchCount: number;
  referenceImageDataUrl: string | null;
  /** Satt når skjemaet er fylt fra en interiørbrief; følger med til det genererte bildet. */
  isInterior?: boolean;
}

export type SetStudioForm = React.Dispatch<React.SetStateAction<StudioFormState>>;
