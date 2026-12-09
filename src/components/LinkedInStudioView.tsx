import React from 'react';
import { StudioGenerationRequest } from '@agents/types';
import { ProviderApiKeys, StudioImageItem } from '../types/studio';
import { ApiKeySetupGuide } from './ApiKeySetupGuide';
import { BannerPanel } from './linkedin/BannerPanel';
import { CompareWorkbench } from './linkedin/CompareWorkbench';
import { CropControls } from './linkedin/CropControls';
import { EmptyUploadState } from './linkedin/EmptyUploadState';
import { FullPreviewModal } from './linkedin/FullPreviewModal';
import { InstructionPanel } from './linkedin/InstructionPanel';
import { ModeBar } from './linkedin/ModeBar';
import { ProfileCardPreview } from './linkedin/ProfileCardPreview';
import { SourcePanel } from './linkedin/SourcePanel';
import { StatusBanners } from './linkedin/StatusBanners';
import { StylePresets } from './linkedin/StylePresets';
import { useLinkedInStudio } from './linkedin/useLinkedInStudio';

interface LinkedInStudioViewProps {
  selectedItem: StudioImageItem;
  apiKeys: ProviderApiKeys;
  onSaveApiKeys: (next: ProviderApiKeys) => void;
  onGeneratePortrait: (req: StudioGenerationRequest) => Promise<StudioImageItem | null>;
  isGenerating: boolean;
  progressMessage?: string;
  generationError?: string | null;
  onClearError?: () => void;
  /** Vises som «Prøv igjen» i feilbanneret når den er satt. */
  onRetryGeneration?: () => void;
  lastEngineNotice?: string | null;
}

export const LinkedInStudioView: React.FC<LinkedInStudioViewProps> = ({
  selectedItem,
  apiKeys,
  onSaveApiKeys,
  onGeneratePortrait,
  isGenerating,
  progressMessage,
  generationError,
  onClearError,
  onRetryGeneration,
  lastEngineNotice,
}) => {
  const s = useLinkedInStudio({ selectedItem, apiKeys, onGeneratePortrait, onClearError });
  const { layoutMode, needsUpload } = s;

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-5 space-y-5">
      <ModeBar
        layoutMode={layoutMode}
        onLayoutModeChange={s.setLayoutMode}
        hasPaidKey={s.hasPaidKey}
        hasAnyUserKey={s.hasAnyUserKey}
        onOpenKeyGuide={() => s.setKeyGuideOpen(true)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[410px_minmax(0,1fr)] gap-6 items-start">
        {/* VENSTRE KOLONNE: Opplasting, 1-klikks optimalisering, instrukser & stil */}
        <div className="space-y-4">
          <SourcePanel s={s} isGenerating={isGenerating} />
          <InstructionPanel s={s} isGenerating={isGenerating} progressMessage={progressMessage} />
          <StylePresets selectedPackId={s.selectedPackId} onSelect={s.setSelectedPackId} />
        </div>

        {/* HØYRE KOLONNE: arbeidsbenk, retusj og LinkedIn-kort */}
        <div className="space-y-4">
          <StatusBanners
            generationError={generationError}
            onClearError={onClearError}
            onRetryGeneration={onRetryGeneration}
            isGenerating={isGenerating}
            generatedHeadshot={s.generatedHeadshot}
            activeHistoryIdx={s.activeHistoryIdx}
            lastEngineNotice={lastEngineNotice}
            hasPaidKey={s.hasPaidKey}
            onOpenKeyGuide={() => s.setKeyGuideOpen(true)}
            onOpenFullPreview={() => s.setFullPreviewOpen(true)}
          />

          {needsUpload && <EmptyUploadState onPickFile={() => s.fileRef.current?.click()} />}

          {!needsUpload && (layoutMode === 'both' || layoutMode === 'side_by_side') && (
            <CompareWorkbench s={s} isGenerating={isGenerating} progressMessage={progressMessage} />
          )}

          {!needsUpload && (layoutMode === 'both' || layoutMode === 'linkedin_card') && (
            <>
              <ProfileCardPreview
                s={s}
                isGenerating={isGenerating}
                progressMessage={progressMessage}
              />
              <CropControls s={s} />
              <BannerPanel
                effectiveBannerImage={s.effectiveBannerImage}
                disabled={isGenerating || s.generatingBanner}
                onGenerate={s.handleGenerateBanner}
              />
            </>
          )}
        </div>
      </div>

      {s.fullPreviewOpen && (
        <FullPreviewModal
          originalUrl={s.originalReferenceUrl}
          workingUrl={s.workingPortraitUrl}
          onClose={() => s.setFullPreviewOpen(false)}
        />
      )}

      {/* Nøkkel-guide som modal (mister ikke opplastet bilde) */}
      {s.keyGuideOpen && (
        <ApiKeySetupGuide
          apiKeys={apiKeys}
          onSaveApiKeys={onSaveApiKeys}
          onCloseModal={() => s.setKeyGuideOpen(false)}
        />
      )}
    </div>
  );
};
