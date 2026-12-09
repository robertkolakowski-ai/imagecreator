import { useState } from 'react';
import { StudioGenerationRequest } from '@agents/types';
import { analyzeImageWithDirector, PhotoCritiqueReport } from '../../services/photoCritic';
import { ProviderApiKeys, StudioImageItem } from '../../types/studio';
import type { SetStudioForm } from './types';
import type { StudioFormState } from './types';

interface UseCritiqueArgs {
  selectedItem: StudioImageItem;
  apiKeys: ProviderApiKeys;
  isGenerating: boolean;
  qualityTier: StudioFormState['qualityTier'];
  setStudioForm: SetStudioForm;
  onGenerate: (req: StudioGenerationRequest) => Promise<unknown>;
}

/** AI Foto-Regissør: kjører bildekritikk og kan sende forbedringsforslaget videre som Kontext-redigering. */
export function useCritique({
  selectedItem,
  apiKeys,
  isGenerating,
  qualityTier,
  setStudioForm,
  onGenerate,
}: UseCritiqueArgs) {
  const [report, setReport] = useState<PhotoCritiqueReport | null>(null);
  const [running, setRunning] = useState(false);

  const run = async () => {
    if (running) return;
    setRunning(true);
    try {
      setReport(await analyzeImageWithDirector(selectedItem, apiKeys));
    } finally {
      setRunning(false);
    }
  };

  const applyKontext = async () => {
    if (!report || isGenerating) return;
    const promptNo = report.suggestedKontextPromptNo;
    setStudioForm((prev) => ({
      ...prev,
      referenceImageDataUrl: selectedItem.imageUrl,
      specialistModel: 'flux_kontext_edit',
      prompt: promptNo,
    }));
    setReport(null);
    await onGenerate({
      prompt: promptNo,
      genre: selectedItem.genre,
      qualityTier,
      aspectRatio: selectedItem.aspectRatio,
      lens: selectedItem.lens,
      lighting: selectedItem.lighting,
      specialistModel: 'flux_kontext_edit',
      magicPrompt: true,
      creativity: 3.5,
      batchCount: 1,
      hasReferenceImage: true,
      referenceImageDataUrl: selectedItem.imageUrl,
    });
  };

  return { report, running, run, applyKontext, close: () => setReport(null) };
}
