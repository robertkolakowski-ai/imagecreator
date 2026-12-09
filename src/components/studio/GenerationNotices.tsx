import React from 'react';
import { Check, RefreshCw, X } from 'lucide-react';

interface GenerationNoticesProps {
  generationError?: string | null;
  generationErrorDetail?: string | null;
  onRetryGeneration?: () => void;
  onClearError?: () => void;
  isGenerating: boolean;
  lastEngineNotice?: string | null;
  seed: number;
}

/** Feilbanner (med «Prøv igjen») og grønn motor-melding over tekstboksen. */
export const GenerationNotices: React.FC<GenerationNoticesProps> = ({
  generationError,
  generationErrorDetail,
  onRetryGeneration,
  onClearError,
  isGenerating,
  lastEngineNotice,
  seed,
}) => (
  <>
      {generationError && (
        <div role="alert" className="rounded-xl bg-rose-950/80 border border-rose-500/40 px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs text-rose-200">
          <div className="min-w-0">
            <span className="font-semibold text-rose-100 block">
              Generering feilet
            </span>
            <span className="text-xs leading-relaxed block">
              {generationError}
            </span>
            {generationErrorDetail && (
              <details className="mt-1">
                <summary className="text-[11px] text-rose-300 cursor-pointer">
                  Tekniske detaljer
                </summary>
                <span className="text-[11px] font-mono text-rose-300 break-words block mt-0.5">
                  {generationErrorDetail}
                </span>
              </details>
            )}
            {onRetryGeneration && (
              <button
                type="button"
                onClick={onRetryGeneration}
                disabled={isGenerating}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-50 text-xs font-medium disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-300 [@media(pointer:coarse)]:min-h-[44px]"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" /> Prøv igjen
              </button>
            )}
          </div>
          {onClearError && (
            <button
              type="button"
              onClick={onClearError}
              aria-label="Lukk feilmelding"
              className="p-1 text-rose-300 hover:text-white shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-300 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:items-center [@media(pointer:coarse)]:justify-center"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {lastEngineNotice && !generationError && (
        <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/25 px-3 py-1.5 flex items-center justify-between text-[11px] text-emerald-200">
          <span className="flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            {lastEngineNotice}
          </span>
          <span className="font-mono text-emerald-300">
            Seed #{seed}
          </span>
        </div>
      )}
  </>
);
