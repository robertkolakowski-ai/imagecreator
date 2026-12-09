import React, { useRef } from 'react';
import { QualityTierId, StudioGenerationRequest } from '@agents/types';
import { restoreStudioForm } from '../../services/restoreStudioForm';
import { ProviderApiKeys, StudioImageItem } from '../../types/studio';
import { compressImageToDataUrl } from './imageUtils';
import type { SetStudioForm, StudioFormState } from './types';

interface UseStudioActionsArgs {
  selectedItem: StudioImageItem;
  studioForm: StudioFormState;
  setStudioForm: SetStudioForm;
  apiKeys: ProviderApiKeys;
  isGenerating: boolean;
  onGenerate: (req: StudioGenerationRequest) => Promise<unknown>;
  onSelectItem: (item: StudioImageItem) => void;
  onDismissUploadBanner?: () => void;
}

/** Delt logikk for studioet: generering fra skjemaet, oppskalering, redigering og filopplasting. */
export function useStudioActions({
  selectedItem,
  studioForm,
  setStudioForm,
  apiKeys,
  isGenerating,
  onGenerate,
  onSelectItem,
  onDismissUploadBanner,
}: UseStudioActionsArgs) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const promptInputRef = useRef<HTMLTextAreaElement>(null);

  const focusPromptSoon = () => setTimeout(() => promptInputRef.current?.focus(), 60);

  const triggerGenerate = async (override?: Partial<StudioGenerationRequest>) => {
    if (isGenerating) return;
    await onGenerate({
      prompt: studioForm.prompt,
      negativePrompt: studioForm.negativePrompt,
      genre: studioForm.genre,
      qualityTier: studioForm.qualityTier,
      aspectRatio: studioForm.aspectRatio,
      lens: studioForm.lens,
      lighting: studioForm.lighting,
      specialistModel: studioForm.specialistModel,
      magicPrompt: studioForm.magicPrompt,
      seed: studioForm.seedLocked ? studioForm.seedValue : null,
      creativity: studioForm.creativity,
      batchCount: studioForm.batchCount,
      preferredProvider: apiKeys.activeProvider,
      hasReferenceImage: Boolean(studioForm.referenceImageDataUrl),
      referenceImageDataUrl: studioForm.referenceImageDataUrl,
      ...override,
    });
  };

  const upgradeSameSeed = async () => {
    const nextTier: QualityTierId =
      selectedItem.qualityTier === 'studio_hd' ? 'master_4k' : 'studio_hd';
    setStudioForm((prev) => ({
      ...prev,
      prompt: selectedItem.promptNo,
      genre: selectedItem.genre,
      qualityTier: nextTier,
      aspectRatio: selectedItem.aspectRatio,
      lens: selectedItem.lens,
      lighting: selectedItem.lighting,
      seedLocked: true,
      seedValue: selectedItem.seed,
    }));
    await triggerGenerate({
      prompt: selectedItem.promptNo,
      genre: selectedItem.genre,
      qualityTier: nextTier,
      aspectRatio: selectedItem.aspectRatio,
      lens: selectedItem.lens,
      lighting: selectedItem.lighting,
      seed: selectedItem.seed,
      batchCount: 1,
    });
  };

  const editWithKontext = () => {
    setStudioForm((prev) => ({
      ...prev,
      referenceImageDataUrl: selectedItem.imageUrl,
      specialistModel: 'flux_kontext_edit',
      prompt: '',
    }));
    focusPromptSoon();
  };

  /** Velger et bilde og gjenoppretter skjemaet (inkl. interiørbrief) fra det. */
  const loadItem = (item: StudioImageItem) => {
    onSelectItem(item);
    setStudioForm((prev) => restoreStudioForm(prev, item));
    focusPromptSoon();
  };

  const handleReferenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageToDataUrl(file);
    setStudioForm((prev) => ({
      ...prev,
      referenceImageDataUrl: compressed,
      specialistModel: 'flux_kontext_edit',
    }));
    onDismissUploadBanner?.();
  };

  return {
    fileInputRef,
    promptInputRef,
    pickFile: () => fileInputRef.current?.click(),
    triggerGenerate,
    upgradeSameSeed,
    editWithKontext,
    loadItem,
    handleReferenceUpload,
  };
}
