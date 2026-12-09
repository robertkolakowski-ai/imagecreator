import React, { useMemo } from 'react';
import { Plus, X } from 'lucide-react';
import { QUICK_PROMPT_IDEAS } from '../../data/presets';
import {
  analyzePromptQuality,
  buildThreePromptSuggestions,
  STEP_BY_STEP_BUILDER,
} from '../../services/promptCoach';
import type { SetStudioForm, StudioFormState } from './types';

export type CoachTab = 'ideas' | 'enhance' | 'builder';

interface CoachDrawerProps {
  studioForm: StudioFormState;
  setStudioForm: SetStudioForm;
  tab: CoachTab;
  onTabChange: (tab: CoachTab) => void;
  onClose: () => void;
  onAppendChip: (fragment: string) => void;
}

/** Valgfri idéhjelp- og prompt-coach-skuff (hurtig-idéer, 3 forslag, byggeklosser). */
export const CoachDrawer: React.FC<CoachDrawerProps> = ({
  studioForm,
  setStudioForm,
  tab: coachTab,
  onTabChange,
  onClose,
  onAppendChip,
}) => {
  const coach = useMemo(
    () =>
      analyzePromptQuality(
        studioForm.prompt,
        studioForm.genre,
        Boolean(studioForm.referenceImageDataUrl),
        studioForm.aspectRatio,
        studioForm.lens,
        studioForm.specialistModel
      ),
    [
      studioForm.prompt,
      studioForm.genre,
      studioForm.referenceImageDataUrl,
      studioForm.aspectRatio,
      studioForm.lens,
      studioForm.specialistModel,
    ]
  );

  const threeSuggestions = useMemo(
    () =>
      buildThreePromptSuggestions(
        studioForm.prompt,
        studioForm.genre,
        Boolean(studioForm.referenceImageDataUrl)
      ),
    [studioForm.prompt, studioForm.genre, studioForm.referenceImageDataUrl]
  );

  return (
          <div className="studio-surface rounded-2xl p-4 space-y-3 border border-indigo-400/30 animate-fadeIn">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'ideas', label: 'Hurtig-idéer' },
                    { id: 'enhance', label: '3 forbedrede forslag' },
                    { id: 'builder', label: 'Byggeklosser' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onTabChange(t.id)}
                    className={`[@media(pointer:coarse)]:min-h-[44px] px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                      coachTab === t.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white/[0.04] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-label="Lukk idéhjelp" onClick={() => onClose()}
                className="p-1 text-zinc-400 hover:text-white [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:items-center [@media(pointer:coarse)]:justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {coachTab === 'ideas' && (
              <div className="space-y-2.5">
                <p className="text-[11px] text-zinc-400">
                  {coach.coachAdvice}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPT_IDEAS.map((idea) => (
                    <button
                      key={idea.label}
                      type="button"
                      onClick={() => {
                        setStudioForm((prev) => ({
                          ...prev,
                          prompt: idea.prompt,
                          genre: idea.genre,
                        }));
                        onClose();
                      }}
                      className="text-xs px-3 py-1.5 rounded-xl bg-[#090B11] hover:bg-indigo-500/20 text-zinc-200 border border-white/[0.08] transition [@media(pointer:coarse)]:min-h-[44px]"
                    >
                      {idea.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {coachTab === 'enhance' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {threeSuggestions.map((sug) => (
                  <button
                    key={sug.id}
                    type="button"
                    onClick={() => {
                      setStudioForm((prev) => ({
                        ...prev,
                        prompt: sug.promptNo,
                        genre: sug.recommendedGenre,
                        aspectRatio: sug.recommendedAspect,
                        lens: sug.recommendedLens,
                        lighting: sug.recommendedLighting,
                        specialistModel: sug.recommendedSpecialist,
                      }));
                      onClose();
                    }}
                    className="rounded-xl bg-[#090B11] border border-white/[0.08] hover:border-indigo-400/50 p-3 text-left space-y-1.5 transition [@media(pointer:coarse)]:min-h-[44px]"
                  >
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 inline-block">
                      {sug.styleBadge}
                    </span>
                    <p className="text-xs font-semibold text-white">
                      {sug.title}
                    </p>
                    <p className="text-[11px] text-zinc-300 line-clamp-3">
                      «{sug.promptNo}»
                    </p>
                  </button>
                ))}
              </div>
            )}

            {coachTab === 'builder' && (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {STEP_BY_STEP_BUILDER.map((cat) => (
                  <div key={cat.id} className="space-y-1">
                    <span className="text-[11px] font-semibold text-indigo-200 block">
                      {cat.stepTitle}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {cat.options.map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => onAppendChip(opt.text)}
                          className="text-[11px] px-2.5 py-1 rounded-lg bg-[#090B11] hover:bg-indigo-500/20 text-zinc-300 border border-white/[0.07] flex items-center gap-1 [@media(pointer:coarse)]:min-h-[44px]"
                        >
                          <Plus className="w-3 h-3 text-indigo-400" />
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
  );
};
