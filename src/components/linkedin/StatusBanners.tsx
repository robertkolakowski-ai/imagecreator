import React from 'react';
import { AlertCircle, Check, KeyRound, Maximize2, RefreshCw, X } from 'lucide-react';
import type { StudioImageItem } from '../../types/studio';

interface Props {
  generationError?: string | null;
  onClearError?: () => void;
  onRetryGeneration?: () => void;
  isGenerating: boolean;
  generatedHeadshot: StudioImageItem | null;
  activeHistoryIdx: number;
  lastEngineNotice?: string | null;
  hasPaidKey: boolean;
  onOpenKeyGuide: () => void;
  onOpenFullPreview: () => void;
}

/** Feilmelding (med valgfri «Prøv igjen») og statuskort etter generering. */
export const StatusBanners: React.FC<Props> = ({
  generationError,
  onClearError,
  onRetryGeneration,
  isGenerating,
  generatedHeadshot,
  activeHistoryIdx,
  lastEngineNotice,
  hasPaidKey,
  onOpenKeyGuide,
  onOpenFullPreview,
}) => {
  return (
    <>
      {generationError && (
        <div className="rounded-xl bg-rose-950/85 border border-rose-500/45 px-4 py-3 flex items-start justify-between gap-3 text-xs text-rose-200">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-white block">
                Kunne ikke fullføre genereringen:
              </span>
              <span>{generationError}</span>
              {onRetryGeneration && (
                <button
                  type="button"
                  onClick={onRetryGeneration}
                  disabled={isGenerating}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-50 text-xs font-medium disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-300"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" /> Prøv igjen
                </button>
              )}
            </div>
          </div>
          {onClearError && (
            <button
              type="button"
              aria-label="Lukk feilmelding"
              onClick={onClearError}
              className="text-rose-300 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {generatedHeadshot && !isGenerating && (
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-4 py-2.5 text-xs text-emerald-200 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-medium">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Utkast #{activeHistoryIdx + 1} er klar! (
                {lastEngineNotice || generatedHeadshot.providerUsed})
              </span>
            </span>
            <div className="flex items-center gap-2">
              {!hasPaidKey && (
                <button
                  type="button"
                  onClick={() => onOpenKeyGuide()}
                  className="px-2.5 py-1 rounded-lg bg-indigo-500/25 hover:bg-indigo-500/35 text-indigo-100 text-[11px] font-semibold flex items-center gap-1"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>Få Pro-kvalitet (~42 øre)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenFullPreview()}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-white text-[11px] font-semibold flex items-center gap-1"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Fullskjerm</span>
              </button>
            </div>
          </div>
          {generatedHeadshot.graphTrace?.parsedIntent && (
            <div className="text-[11px] text-emerald-100/90 bg-black/20 rounded-lg px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>Utført instruks:</strong>{' '}
                {generatedHeadshot.graphTrace.parsedIntent.understoodSummaryNo}
              </span>
              <span className="text-[11px] font-mono text-emerald-300/80">
                {generatedHeadshot.graphTrace.parsedIntent.interpreterEngine}
              </span>
            </div>
          )}
        </div>
      )}
    </>
  );
};
