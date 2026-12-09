import { BookOpen } from 'lucide-react';
import { PROMPT_CATEGORIES } from '../../data/promptLibrary/categories';
import type { PromptLibraryState } from './usePromptLibrary';
import type { Lang } from './promptLibraryShared';

export function PromptLibraryHeader({ lib }: { lib: PromptLibraryState }) {
  const { lang, setLang, stats, t } = lib;
  return (
    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
      <div className="space-y-2 max-w-3xl">
        <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
          <BookOpen className="w-3.5 h-3.5" />
          <span>{t('Promptbibliotek', 'Prompt library')}</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
          {t(
            `${stats.total} profesjonelle prompter – start sterkt, tilpass raskt`,
            `${stats.total} professional prompts – start strong, customize fast`
          )}
        </h1>
        <p className="text-sm text-zinc-400 leading-relaxed">
          {t(
            'Kuraterte bilde- og videoprompter på norsk og engelsk. Søk på begge språk, fyll inn [variabler], kopier eller send rett til Skaperstudio / Video.',
            'Curated image and video prompts in Norwegian and English. Search in both languages, fill in [variables], copy or send straight to Studio / Video.'
          )}
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-zinc-300">
            {stats.total} {t('prompter', 'prompts')}
          </span>
          <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-zinc-300">
            {stats.image} {t('bilde', 'image')}
          </span>
          <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-zinc-300">
            {stats.video} {t('video', 'video')}
          </span>
          <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-zinc-300">
            {PROMPT_CATEGORIES.length} {t('kategorier', 'categories')}
          </span>
        </div>
      </div>

      {/* Language toggle */}
      <div className="flex items-center gap-1 bg-[#090B11] p-1 rounded-xl border border-white/[0.07] shrink-0 self-start">
        {(
          [
            { id: 'no', label: 'NO' },
            { id: 'en', label: 'EN' },
          ] as Array<{ id: Lang; label: string }>
        ).map((l) => (
          <button
            key={l.id}
            onClick={() => setLang(l.id)}
            aria-pressed={lang === l.id}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px] ${
              lang === l.id
                ? 'bg-indigo-500/25 text-white ring-1 ring-indigo-400/40'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>
    </div>
  );
}
