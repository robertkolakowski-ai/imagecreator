import { isImageModelId } from '@agents/studio-graph/imageModels';
import type { StudioFormState } from '../components/StudioView';
import type { StudioImageItem } from '../types/studio';

/** Eldre bilder uten lagrede innstillinger faller tilbake til metadataene de har. */
export function restoreStudioForm(previous: StudioFormState, item: StudioImageItem): StudioFormState {
  const saved = item.generationSettings;
  return {
    ...previous,
    prompt: item.promptNo,
    negativePrompt: saved?.negativePrompt ?? '',
    genre: item.genre,
    qualityTier: item.qualityTier,
    aspectRatio: item.aspectRatio,
    lens: item.lens,
    lighting: item.lighting,
    specialistModel: saved?.specialistModel ?? 'auto',
    imageModel: isImageModelId(saved?.imageModel) ? saved.imageModel : 'auto',
    imageModelVariant: saved?.imageModelVariant,
    magicPrompt: saved?.magicPrompt ?? true,
    creativity: saved?.creativity ?? previous.creativity,
    batchCount: saved?.batchCount ?? 1,
    seedLocked: saved?.seedLocked ?? false,
    seedValue: item.seed,
    referenceImageDataUrl: saved?.hasReferenceImage ? item.compareBeforeUrl ?? null : null,
  };
}
