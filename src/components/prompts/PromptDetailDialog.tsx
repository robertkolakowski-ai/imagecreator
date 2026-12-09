import { Check, Copy, Heart, Sparkles } from 'lucide-react';
import { Button, Dialog } from '../ui';
import type { PromptLibraryState } from './usePromptLibrary';
import { DIFFICULTY_LABEL, DIFFICULTY_STYLE } from './promptLibraryShared';

export function PromptDetailDialog({ lib }: { lib: PromptLibraryState }) {
  const {
    lang,
    selected,
    setSelected,
    setQuery,
    favorites,
    toggleFavorite,
    variableValues,
    setVariableValues,
    filledPreview,
    detailCopied,
    handleCopy,
    handleUse,
    t,
  } = lib;
  return (
    <Dialog
      open={Boolean(selected)}
      onClose={() => setSelected(null)}
      title={selected ? (lang === 'no' ? selected.titleNo : selected.titleEn) : ''}
      description={
        selected
          ? `${lang === 'no' ? selected.categoryNo : selected.categoryEn} · ${lang === 'no' ? selected.subcategoryNo : selected.subcategoryEn}`
          : undefined
      }
      className="!max-w-2xl"
    >
      {selected && (
        <div className="space-y-5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-mono px-1.5 py-0.5 rounded border ${
                selected.mediaType === 'image'
                  ? 'bg-sky-500/15 text-sky-300 border-sky-500/25'
                  : 'bg-violet-500/15 text-violet-300 border-violet-500/25'
              }`}
            >
              {selected.mediaType === 'image' ? t('Bilde', 'Image') : t('Video', 'Video')}
            </span>
            <span
              className={`text-[11px] font-mono px-1.5 py-0.5 rounded border ${DIFFICULTY_STYLE[selected.difficulty]}`}
            >
              {DIFFICULTY_LABEL[selected.difficulty][lang]}
            </span>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-zinc-400">
              {selected.id}
            </span>
            <button
              type="button"
              onClick={() => toggleFavorite(selected.id)}
              aria-pressed={Boolean(favorites[selected.id])}
              className="ml-auto p-2 rounded-xl border border-white/[0.08] bg-[#090B11] text-zinc-300 hover:text-amber-300 transition [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:min-h-[44px] inline-flex items-center justify-center"
              aria-label={t('Favoritt', 'Favorite')}
            >
              <Heart
                className={`w-4 h-4 ${favorites[selected.id] ? 'fill-amber-300 text-amber-300' : ''}`}
              />
            </button>
          </div>
          {/* Variables */}
          {(selected.variables?.length ?? 0) > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold text-white">
                {t('Tilpass [variabler]', 'Customize [variables]')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(selected.variables || []).map((v) => (
                  <label key={v.key} className="space-y-1 block">
                    <span className="text-[11px] text-zinc-400">
                      {lang === 'no' ? v.labelNo : v.labelEn}
                      <span className="font-mono text-zinc-400"> [{v.key}]</span>
                    </span>
                    <input
                      value={variableValues[v.key] || ''}
                      onChange={(e) =>
                        setVariableValues((prev) => ({
                          ...prev,
                          [v.key]: e.target.value,
                        }))
                      }
                      placeholder={lang === 'no' ? v.exampleNo : v.exampleEn}
                      className="w-full bg-[#090B11] border border-white/[0.08] focus:border-indigo-400/60 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 transition"
                    />
                  </label>
                ))}
              </div>
            </section>
          )}

          {/* Live preview */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-white">
                {t('Ferdig prompt (forhåndsvisning)', 'Finished prompt (preview)')}
              </h3>
              <span className="text-[11px] font-mono text-zinc-400 uppercase">{lang}</span>
            </div>
            <div className="rounded-xl bg-[#090B11] border border-white/[0.08] p-3.5 text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap">
              {filledPreview}
            </div>
            {(selected.negativePromptNo || selected.negativePromptEn) && (
              <div className="rounded-xl bg-rose-500/[0.06] border border-rose-500/20 p-3.5 text-xs text-rose-200/90 leading-relaxed">
                <span className="font-semibold">{t('Unngå: ', 'Avoid: ')}</span>
                {lang === 'no' ? selected.negativePromptNo : selected.negativePromptEn}
              </div>
            )}
          </section>

          {/* Recommended settings */}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-white">
              {t('Anbefalte innstillinger', 'Recommended settings')}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {selected.genre && (
                <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-indigo-500/15 text-indigo-200 border border-indigo-500/25">
                  {selected.genre}
                </span>
              )}
              {selected.recommendedTier && (
                <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-zinc-300">
                  {selected.recommendedTier}
                </span>
              )}
              {selected.aspectRatio && (
                <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-zinc-300">
                  {selected.aspectRatio}
                </span>
              )}
              {selected.lens && (
                <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-zinc-300">
                  {selected.lens}
                </span>
              )}
              {selected.lighting && (
                <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-zinc-300">
                  {selected.lighting}
                </span>
              )}
              {selected.specialistModel && (
                <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-zinc-300">
                  {selected.specialistModel}
                </span>
              )}
            </div>
          </section>

          {/* Use cases + tags */}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-white">{t('Bruksområder', 'Use cases')}</h3>
            <div className="flex flex-wrap gap-1.5">
              {(lang === 'no' ? selected.useCasesNo : selected.useCasesEn).map((u) => (
                <span
                  key={u}
                  className="text-[11px] px-2 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-zinc-300"
                >
                  {u}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-1 pt-1">
              {(lang === 'no' ? selected.tagsNo : selected.tagsEn).map((tag) => (
                <button
                  key={tag}
                  onClick={() => {
                    setQuery(tag);
                    setSelected(null);
                  }}
                  className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.07] text-zinc-400 hover:text-white transition"
                >
                  #{tag}
                </button>
              ))}
            </div>
            {(selected.notesNo || selected.notesEn) && (
              <p className="text-[11px] text-zinc-400 leading-relaxed pt-1">
                {lang === 'no' ? selected.notesNo : selected.notesEn}
              </p>
            )}
          </section>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2 pt-1 pb-2">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => handleCopy(selected, filledPreview)}
              className="flex-1 !text-xs text-zinc-200"
              icon={
                detailCopied ? (
                  <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4" aria-hidden="true" />
                )
              }
            >
              {detailCopied ? t('Kopiert!', 'Copied!') : t('Kopier prompt', 'Copy prompt')}
            </Button>
            <Button
              size="lg"
              onClick={() => handleUse(selected)}
              className="flex-1 !text-xs bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 shadow-lg shadow-indigo-500/25"
              icon={<Sparkles className="w-4 h-4" aria-hidden="true" />}
            >
              {selected.mediaType === 'image'
                ? t('Bruk i Skaperstudio', 'Use in Studio')
                : t('Bruk i Video', 'Use in Video')}
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
