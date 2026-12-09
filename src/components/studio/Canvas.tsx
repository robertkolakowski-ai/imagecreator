import React, { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { StudioGenerationRequest } from '@agents/types';
import { LUT_PRESETS, DarkroomAdjustments, MainTabId, ProviderApiKeys, StudioImageItem } from '../../types/studio';
import { SynthesisProgressEvent } from '../../services/imageEngine';
import { CanvasToolbar } from './CanvasToolbar';
import { CritiqueReportPanel } from './CritiqueReportPanel';
import { PromptInspector } from './PromptInspector';
import { useCritique } from './useCritique';
import type { SetStudioForm, StudioFormState } from './types';

interface CanvasProps {
  selectedItem: StudioImageItem;
  studioForm: StudioFormState;
  setStudioForm: SetStudioForm;
  apiKeys: ProviderApiKeys;
  isGenerating: boolean;
  progressEvent: SynthesisProgressEvent | null;
  onGenerate: (req: StudioGenerationRequest) => Promise<unknown>;
  onToggleFavorite: (id: string) => void;
  onOpenInDarkroom: (item: StudioImageItem) => void;
  onOpenDarkroomWithTool?: (
    item: StudioImageItem,
    tool: 'grade' | 'inpaint' | 'cutout',
    presetAdjustments?: DarkroomAdjustments
  ) => void;
  onNavigateTab: (tab: MainTabId) => void;
  onUpgradeSameSeed: () => void;
  onEditWithKontext: () => void;
  onLoadItem: (item: StudioImageItem) => void;
}

/** Midtre scene: valgt bilde, før/etter, verktøylinje, kritikk-rapport, AI-oppskrift og fullskjerm. */
export const Canvas: React.FC<CanvasProps> = ({
  selectedItem,
  studioForm,
  setStudioForm,
  apiKeys,
  isGenerating,
  progressEvent,
  onGenerate,
  onToggleFavorite,
  onOpenInDarkroom,
  onOpenDarkroomWithTool,
  onNavigateTab,
  onUpgradeSameSeed,
  onEditWithKontext,
  onLoadItem,
}) => {
  const [showPromptInspector, setShowPromptInspector] = useState(false);
  const [splitCompareMode, setSplitCompareMode] = useState(false);
  const [splitPercent, setSplitPercent] = useState(50);
  const [zoomed, setZoomed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const critique = useCritique({
    selectedItem,
    apiKeys,
    isGenerating,
    qualityTier: studioForm.qualityTier,
    setStudioForm,
    onGenerate,
  });

  const activeLut =
    LUT_PRESETS.find(
      (l) =>
        l.id ===
        (selectedItem.darkroom?.lutId || selectedItem.graphTrace.recommendedLut)
    ) ?? LUT_PRESETS[1];

  return (
    <>
      {/* Kun vist dersom bruker åpner AI-oppskrift fra menyen */}
      {showPromptInspector && (
        <PromptInspector item={selectedItem} onClose={() => setShowPromptInspector(false)} />
      )}

      {/* Midt: Selve Hovedbildet / Lerretet */}
      <div className="my-2 flex-1 flex flex-col items-center justify-center">
        <div className="relative group max-w-4xl w-full flex flex-col items-center">
            <div
              aria-busy={isGenerating}
              className={`relative rounded-2xl overflow-hidden border border-white/10 shadow-[0_28px_70px_-15px_rgba(0,0,0,0.85)] bg-[#0B0D14] transition-all duration-300 ${
                zoomed
                  ? 'max-h-none cursor-zoom-out'
                  : 'max-h-[36vh] lg:max-h-[54vh] cursor-zoom-in'
              }`}
              onClick={() => !splitCompareMode && setZoomed((z) => !z)}
            >
              <img
                src={selectedItem.imageUrl}
                alt={selectedItem.title}
                style={{
                  filter: splitCompareMode ? activeLut.cssFilter : 'none',
                }}
                className={`block w-full h-full object-contain ${
                  zoomed ? 'max-h-[80vh]' : 'max-h-[36vh] lg:max-h-[54vh]'
                }`}
              />

              {splitCompareMode && (
                <>
                  <div
                    className="absolute inset-0 overflow-hidden pointer-events-none"
                    style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                  >
                    <img
                      src={selectedItem.compareBeforeUrl || selectedItem.imageUrl}
                      alt="Før etterbehandling"
                      className={`block w-full h-full object-contain ${
                        zoomed ? 'max-h-[80vh]' : 'max-h-[36vh] lg:max-h-[54vh]'
                      }`}
                      style={{ filter: 'contrast(0.92) saturate(0.85)' }}
                    />
                  </div>
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_12px_rgba(255,255,255,0.9)] pointer-events-none"
                    style={{ left: `${splitPercent}%` }}
                  >
                    <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-zinc-950/90 border border-white/40 flex items-center justify-center text-[11px] font-mono text-white">
                      ⇄
                    </div>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={splitPercent}
                    onChange={(e) => setSplitPercent(Number(e.target.value))}
                    onClick={(e) => e.stopPropagation()}
                    aria-label="Før og etter sammenligning"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                  />
                  <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/70 text-[11px] font-mono text-zinc-300 border border-white/10">
                    FØR
                  </span>
                  <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-indigo-950/85 text-[11px] font-mono text-indigo-200 border border-indigo-400/30">
                    ETTER
                  </span>
                </>
              )}

              {/* Skjermleser-annonsering av gjeldende steg (regionen finnes hele tiden så endringer leses opp) */}
              <p role="status" aria-live="polite" className="sr-only">
                {isGenerating
                  ? `${progressEvent?.message || 'Skaper bildet ditt...'} Steg ${(progressEvent?.stepIndex ?? 0) + 1} av 6.`
                  : ''}
              </p>
              {isGenerating && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[#07080C]/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center"
                >
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center mb-3">
                    <Loader2 className="w-6 h-6 text-indigo-300 animate-spin motion-reduce:animate-none" />
                  </div>
                  <p className="text-sm font-medium text-white">
                    {progressEvent?.message || 'Skaper bildet ditt...'}
                  </p>
                  <p className="text-xs font-mono text-indigo-300 mt-1">
                    Steg {(progressEvent?.stepIndex ?? 0) + 1} av 6
                  </p>
                  <div className="mt-3 h-1.5 w-48 max-w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-400 transition-all duration-500"
                      style={{ width: `${Math.min(100, (((progressEvent?.stepIndex ?? 0) + 1) / 6) * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

          <CanvasToolbar
            selectedItem={selectedItem}
            splitCompareMode={splitCompareMode}
            onToggleSplit={() => setSplitCompareMode((v) => !v)}
            onRunCritique={critique.run}
            onUpgradeSameSeed={onUpgradeSameSeed}
            onTogglePromptInspector={() => setShowPromptInspector((v) => !v)}
            onOpenLightbox={() => setLightboxOpen(true)}
            onEditWithKontext={onEditWithKontext}
            onLoadItem={onLoadItem}
            onOpenInDarkroom={onOpenInDarkroom}
            onNavigateTab={onNavigateTab}
            onToggleFavorite={onToggleFavorite}
          />

          {critique.report && (
            <CritiqueReportPanel
              report={critique.report}
              selectedItem={selectedItem}
              isGenerating={isGenerating}
              onClose={critique.close}
              onApplyKontext={critique.applyKontext}
              onOpenInDarkroom={onOpenInDarkroom}
              onOpenDarkroomWithTool={onOpenDarkroomWithTool}
            />
          )}
        </div>
      </div>

      {/* Fullskjerms Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-xl flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Lukk fullskjermsvisning"
            className="absolute top-5 right-5 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white [@media(pointer:coarse)]:min-h-[44px]"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={selectedItem.imageUrl}
            alt={selectedItem.title}
            className="max-w-[95vw] max-h-[90vh] object-contain rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
};
