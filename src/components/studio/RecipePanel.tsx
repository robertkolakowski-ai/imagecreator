import React from 'react';
import { BookOpen, X } from 'lucide-react';
import {
  ASPECT_RATIOS,
  GENRES,
  LENSES,
  QUALITY_TIERS,
} from '@agents/studio-graph/catalog';
import { Badge } from '../ui';
import { StudioRecipe } from '../../types/studio';

interface RecipePanelProps {
  recipes: StudioRecipe[];
  recipeName: string;
  onRecipeNameChange: (name: string) => void;
  onClose: () => void;
  onSaveRecipe?: (name: string) => void;
  onApplyRecipe?: (recipe: StudioRecipe) => void;
  onDeleteRecipe?: (id: string) => void;
}

/** Profesjonelle oppskrifter: lagre nåværende innstillinger og bruk eller slett lagrede. */
export const RecipePanel: React.FC<RecipePanelProps> = ({
  recipes,
  recipeName,
  onRecipeNameChange,
  onClose,
  onSaveRecipe,
  onApplyRecipe,
  onDeleteRecipe,
}) => (
          <div className="studio-surface rounded-2xl p-4 space-y-3 border border-indigo-400/30 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <BookOpen className="w-4 h-4 text-indigo-300" />
                Profesjonelle oppskrifter
              </div>
              <button
                type="button"
                aria-label="Lukk oppskrifter" onClick={() => onClose()}
                className="p-1 text-zinc-400 hover:text-white [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:items-center [@media(pointer:coarse)]:justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={recipeName}
                onChange={(e) => onRecipeNameChange(e.target.value)}
                placeholder="Navn på oppskrift (f.eks. «Min kinoportrett-stil»)…"
                className="flex-1 bg-[#10131D] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 focus:border-indigo-400"
              />
              <button
                type="button"
                disabled={!recipeName.trim() || !onSaveRecipe}
                onClick={() => {
                  if (!onSaveRecipe) return;
                  onSaveRecipe(recipeName);
                  onRecipeNameChange('');
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition [@media(pointer:coarse)]:min-h-[44px]"
              >
                Lagre nåværende
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              {recipes.length === 0 && (
                <p className="text-[11px] text-zinc-400 col-span-full py-2">
                  Ingen lagrede oppskrifter ennå — lagre gjerne dagens innstillinger ovenfor.
                </p>
              )}
              {recipes.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl bg-[#090B11] border border-white/[0.08] p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-white leading-tight">
                      {r.name}
                    </span>
                    {r.isBuiltIn && (
                      <Badge variant="info" className="font-mono shrink-0">PRO</Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1 text-[11px] font-mono text-zinc-400">
                    <span className="px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-300">
                      {QUALITY_TIERS[r.qualityTier].badge}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-300">
                      {GENRES[r.genre].shortLabel}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-300">
                      {ASPECT_RATIOS[r.aspectRatio].label}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-300">
                      {LENSES[r.lens].focalBadge}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 line-clamp-2 leading-snug">
                    {r.prompt}
                  </p>
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onApplyRecipe?.(r)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-emerald-700 hover:bg-emerald-600 text-white transition [@media(pointer:coarse)]:min-h-[44px]"
                    >
                      Bruk i studio
                    </button>
                    {!r.isBuiltIn && onDeleteRecipe && (
                      <button
                        type="button"
                        onClick={() => onDeleteRecipe(r.id)}
                        title="Slett oppskrift" aria-label="Slett oppskrift"
                        className="px-2 py-1.5 rounded-lg text-xs bg-white/[0.05] hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 transition [@media(pointer:coarse)]:min-h-[44px]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
);
