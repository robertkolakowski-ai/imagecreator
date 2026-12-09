import React from 'react';
import { StudioGenerationRequest } from '@agents/types';
import { SynthesisProgressEvent } from '../services/imageEngine';
import {
  DarkroomAdjustments,
  MainTabId,
  ProviderApiKeys,
  StudioImageItem,
  StudioRecipe,
} from '../types/studio';
import { Canvas } from './studio/Canvas';
import { ControlPanel } from './studio/ControlPanel';
import { PromptComposer } from './studio/PromptComposer';
import { RecentStrip } from './studio/RecentStrip';
import type { StudioFormState } from './studio/types';
import { useStudioActions } from './studio/useStudioActions';

export type { StudioFormState } from './studio/types';

interface StudioViewProps {
  items: StudioImageItem[];
  selectedItem: StudioImageItem;
  onSelectItem: (item: StudioImageItem) => void;
  onToggleFavorite: (id: string) => void;
  onOpenInDarkroom: (item: StudioImageItem) => void;
  onOpenDarkroomWithTool?: (
    item: StudioImageItem,
    tool: 'grade' | 'inpaint' | 'cutout',
    presetAdjustments?: DarkroomAdjustments
  ) => void;
  onNavigateTab: (tab: MainTabId) => void;
  onGenerate: (req: StudioGenerationRequest) => Promise<unknown>;
  isGenerating: boolean;
  progressEvent: SynthesisProgressEvent | null;
  generationError?: string | null;
  generationErrorDetail?: string | null;
  onRetryGeneration?: () => void;
  onClearError?: () => void;
  lastEngineNotice?: string | null;
  uploadPromptBanner?: boolean;
  onDismissUploadBanner?: () => void;
  apiKeys: ProviderApiKeys;
  studioForm: StudioFormState;
  setStudioForm: React.Dispatch<React.SetStateAction<StudioFormState>>;
  recipes?: StudioRecipe[];
  onSaveRecipe?: (name: string) => void;
  onApplyRecipe?: (recipe: StudioRecipe) => void;
  onDeleteRecipe?: (id: string) => void;
}

/** Tynn sammensetning av studioet: kontrollpanel, lerret + tekstboks og filmrull. */
export const StudioView: React.FC<StudioViewProps> = ({
  items,
  selectedItem,
  onSelectItem,
  onToggleFavorite,
  onOpenInDarkroom,
  onOpenDarkroomWithTool,
  onNavigateTab,
  onGenerate,
  isGenerating,
  progressEvent,
  generationError,
  generationErrorDetail,
  onRetryGeneration,
  onClearError,
  lastEngineNotice,
  uploadPromptBanner,
  onDismissUploadBanner,
  apiKeys,
  studioForm,
  setStudioForm,
  recipes = [],
  onSaveRecipe,
  onApplyRecipe,
  onDeleteRecipe,
}) => {
  const actions = useStudioActions({
    selectedItem,
    studioForm,
    setStudioForm,
    apiKeys,
    isGenerating,
    onGenerate,
    onSelectItem,
    onDismissUploadBanner,
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[310px_minmax(0,1fr)_205px] xl:grid-cols-[324px_minmax(0,1fr)_224px] min-h-[calc(100vh-3.5rem)]">
      <ControlPanel
        studioForm={studioForm}
        setStudioForm={setStudioForm}
        uploadPromptBanner={uploadPromptBanner}
        onNavigateTab={onNavigateTab}
        fileInputRef={actions.fileInputRef}
        onPickFile={actions.pickFile}
        onReferenceUpload={actions.handleReferenceUpload}
      />

      {/* SENTER-SCENE: Rolig, rent lerret + fokusert tekstboks */}
      <section
        aria-label="Skaperstudio"
        id="studio-main"
        className="order-1 lg:order-2 flex flex-col justify-between studio-dot-grid relative lg:min-h-[640px] p-4 lg:p-6"
      >
        <h1 className="sr-only">Skaperstudio</h1>
        <Canvas
          selectedItem={selectedItem}
          studioForm={studioForm}
          setStudioForm={setStudioForm}
          apiKeys={apiKeys}
          isGenerating={isGenerating}
          progressEvent={progressEvent}
          onGenerate={onGenerate}
          onToggleFavorite={onToggleFavorite}
          onOpenInDarkroom={onOpenInDarkroom}
          onOpenDarkroomWithTool={onOpenDarkroomWithTool}
          onNavigateTab={onNavigateTab}
          onUpgradeSameSeed={actions.upgradeSameSeed}
          onEditWithKontext={actions.editWithKontext}
          onLoadItem={actions.loadItem}
        />

        <PromptComposer
          studioForm={studioForm}
          setStudioForm={setStudioForm}
          selectedItem={selectedItem}
          isGenerating={isGenerating}
          promptInputRef={actions.promptInputRef}
          onPickFile={actions.pickFile}
          onGenerate={actions.triggerGenerate}
          onNavigateTab={onNavigateTab}
          generationError={generationError}
          generationErrorDetail={generationErrorDetail}
          onRetryGeneration={onRetryGeneration}
          onClearError={onClearError}
          lastEngineNotice={lastEngineNotice}
          recipes={recipes}
          onSaveRecipe={onSaveRecipe}
          onApplyRecipe={onApplyRecipe}
          onDeleteRecipe={onDeleteRecipe}
        />
      </section>

      <RecentStrip
        items={items}
        selectedItem={selectedItem}
        onLoadItem={actions.loadItem}
        onNavigateTab={onNavigateTab}
      />
    </div>
  );
};
