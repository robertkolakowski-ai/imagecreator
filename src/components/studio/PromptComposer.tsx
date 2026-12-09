import React, { useState } from 'react';
import { QUALITY_TIERS } from '@agents/studio-graph/catalog';
import { parseSemanticStudioIntent } from '@agents/studio-graph/intentParser';
import { QualityTierId, StudioGenerationRequest } from '@agents/types';
import { BookOpen, ImagePlus, Lightbulb, RefreshCw, Sparkles } from 'lucide-react';
import { MainTabId, StudioImageItem, StudioRecipe } from '../../types/studio';
import { CoachDrawer, CoachTab } from './CoachDrawer';
import { GenerationNotices } from './GenerationNotices';
import { RecipePanel } from './RecipePanel';
import type { SetStudioForm, StudioFormState } from './types';

interface PromptComposerProps {
  studioForm: StudioFormState;
  setStudioForm: SetStudioForm;
  selectedItem: StudioImageItem;
  isGenerating: boolean;
  promptInputRef: React.RefObject<HTMLTextAreaElement>;
  onPickFile: () => void;
  onGenerate: (override?: Partial<StudioGenerationRequest>) => Promise<void>;
  onNavigateTab: (tab: MainTabId) => void;
  generationError?: string | null;
  generationErrorDetail?: string | null;
  onRetryGeneration?: () => void;
  onClearError?: () => void;
  lastEngineNotice?: string | null;
  recipes: StudioRecipe[];
  onSaveRecipe?: (name: string) => void;
  onApplyRecipe?: (recipe: StudioRecipe) => void;
  onDeleteRecipe?: (id: string) => void;
}

/** Bunnen av scenen: feilbanner, idéhjelp, oppskrifter, tekstboks, kvalitetsvelger og Generer-knapp. */
export const PromptComposer: React.FC<PromptComposerProps> = ({
  studioForm,
  setStudioForm,
  selectedItem,
  isGenerating,
  promptInputRef,
  onPickFile,
  onGenerate: triggerGenerate,
  onNavigateTab,
  generationError,
  generationErrorDetail,
  onRetryGeneration,
  onClearError,
  lastEngineNotice,
  recipes,
  onSaveRecipe,
  onApplyRecipe,
  onDeleteRecipe,
}) => {
  const [coachOpen, setCoachOpen] = useState(false);
  const [coachTab, setCoachTab] = useState<CoachTab>('ideas');
  const [recipeOpen, setRecipeOpen] = useState(false);
  const [recipeName, setRecipeName] = useState('');

  const appendChipToPrompt = (fragment: string) => {
    setStudioForm((prev) => {
      const trimmed = prev.prompt.trim().replace(/[,.]+$/, '');
      const nextPrompt = trimmed ? `${trimmed}, ${fragment}` : fragment;
      return { ...prev, prompt: nextPrompt };
    });
    promptInputRef.current?.focus();
  };

  return (
    <div className="max-w-4xl w-full mx-auto space-y-2.5">
      <GenerationNotices
        generationError={generationError}
        generationErrorDetail={generationErrorDetail}
        onRetryGeneration={onRetryGeneration}
        onClearError={onClearError}
        isGenerating={isGenerating}
        lastEngineNotice={lastEngineNotice}
        seed={selectedItem.seed}
      />

      {coachOpen && (
        <CoachDrawer
          studioForm={studioForm}
          setStudioForm={setStudioForm}
          tab={coachTab}
          onTabChange={setCoachTab}
          onClose={() => setCoachOpen(false)}
          onAppendChip={appendChipToPrompt}
        />
      )}

      {recipeOpen && (
        <RecipePanel
          recipes={recipes}
          recipeName={recipeName}
          onRecipeNameChange={setRecipeName}
          onClose={() => setRecipeOpen(false)}
          onSaveRecipe={onSaveRecipe}
          onApplyRecipe={onApplyRecipe}
          onDeleteRecipe={onDeleteRecipe}
        />
      )}

      {studioForm.genre === 'architecture' && (
        <button type="button" onClick={() => onNavigateTab('interior')} className="w-full rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.04] p-4 text-left text-sm font-semibold text-cyan-200 hover:bg-cyan-400/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 [@media(pointer:coarse)]:min-h-[44px]">Interiørguide · åpne Interiør-siden →</button>
      )}
        {/* SELVE SKRIVEFELTET – Rent, luftig og oversiktlig */}
        <div className="studio-surface rounded-2xl p-3.5 focus-within:ring-1 focus-within:ring-indigo-400/50 transition space-y-2.5">
          <textarea
            ref={promptInputRef}
            rows={2}
            value={studioForm.prompt}
            onChange={(e) =>
              setStudioForm((prev) => ({ ...prev, prompt: e.target.value }))
            }
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                triggerGenerate();
              }
            }}
            placeholder={
              studioForm.referenceImageDataUrl
                ? 'Beskriv hva du vil endre på bildet på vanlig norsk (f.eks. «kan du fjerne en større del av rynkene, uten slips»)...'
                : 'Beskriv bildet du vil skape på vanlig norsk (f.eks. «Ung dame i beige ullkåpe foran Operaen i Oslo i blåtime»)...'
            }
            className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 resize-none focus:outline-none leading-relaxed"
          />

          {/* Sanntids bekreftelse når bruker skriver */}
          {studioForm.prompt.trim().length > 3 &&
            (() => {
              const liveParsed = parseSemanticStudioIntent(studioForm.prompt);
              return (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] font-medium text-zinc-400">
                    Forstått:
                  </span>
                  {liveParsed.detectedActionsNo.map((act) => (
                    <span
                      key={act}
                      className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300"
                    >
                      ✓ {act}
                    </span>
                  ))}
                  {liveParsed.extractedNegativesEn.length > 0 && (
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-200">
                      Utelater: {liveParsed.extractedNegativesEn.join(', ')}
                    </span>
                  )}
                </div>
              );
            })()}

          {/* Bunnrad i tekstboksen: Valgfri Idéhjelp til venstre · Kvalitet & Generer til høyre */}
          <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onPickFile()}
                title="Last opp bilde for redigering"
                className="px-2.5 py-1.5 rounded-lg text-xs bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-zinc-300 flex items-center gap-1.5 transition [@media(pointer:coarse)]:min-h-[44px]"
              >
                <ImagePlus className="w-3.5 h-3.5 text-indigo-400" />
                <span className="hidden sm:inline">Bilde</span>
              </button>

              <button
                type="button"
                onClick={() => setCoachOpen((v) => !v)}
                className={`[@media(pointer:coarse)]:min-h-[44px] px-2.5 py-1.5 rounded-lg text-xs border flex items-center gap-1.5 transition ${
                  coachOpen
                    ? 'bg-indigo-500/25 border-indigo-400 text-white'
                    : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.07] text-zinc-300'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                <span>Idéhjelp & Forslag</span>
              </button>

              <button
                type="button"
                onClick={() => setRecipeOpen((v) => !v)}
                className={`[@media(pointer:coarse)]:min-h-[44px] px-2.5 py-1.5 rounded-lg text-xs border flex items-center gap-1.5 transition ${
                  recipeOpen
                    ? 'bg-indigo-500/25 border-indigo-400 text-white'
                    : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.07] text-zinc-300'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                <span>Oppskrifter</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {/* Diskret kvalitetsvelger rett ved Generer-knappen */}
              <select
                value={studioForm.qualityTier}
                onChange={(e) =>
                  setStudioForm((prev) => ({
                    ...prev,
                    qualityTier: e.target.value as QualityTierId,
                  }))
                }
                aria-label="Velg bildekvalitet"
                className="bg-[#10131D] border border-white/[0.09] rounded-xl px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 focus:border-indigo-400 [@media(pointer:coarse)]:min-h-[44px]"
              >
                {(Object.keys(QUALITY_TIERS) as QualityTierId[]).map(
                  (tierId) => {
                    const t = QUALITY_TIERS[tierId];
                    return (
                      <option
                        key={tierId}
                        value={tierId}
                        className="bg-[#10131D]"
                      >
                        {t.label} ({t.badge})
                      </option>
                    );
                  }
                )}
              </select>

              <button
                type="button"
                disabled={isGenerating || !studioForm.prompt.trim()}
                onClick={() => triggerGenerate()}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-indigo-500/25 transition [@media(pointer:coarse)]:min-h-[44px]"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Genererer...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {studioForm.referenceImageDataUrl
                        ? 'Utfør på bilde'
                        : 'Generer bilde'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
    </div>
  );
};
