/// <reference types="vite/client" />
import { Check, Copy, Film, Heart, Image as ImageIcon, Sparkles } from 'lucide-react';
import { Button } from '../ui';
import { PromptPreviewImage } from './PromptPreviewImage';
import {
  getPromptPreviewPath,
  getCategoryPreviewPath,
  hasIndividualPreview,
} from '../../data/promptLibrary/previews';
import type { PromptCatalogItem } from '../../types/promptLibrary';
import type { PromptLibraryState } from './usePromptLibrary';
import { DIFFICULTY_LABEL, DIFFICULTY_STYLE } from './promptLibraryShared';

export function PromptCard({ item, lib }: { item: PromptCatalogItem; lib: PromptLibraryState }) {
  const {
    lang,
    favorites,
    copiedId,
    toggleFavorite,
    setSelected,
    setQuery,
    handleCopy,
    handleCardUse,
    t,
  } = lib;
  const isFav = Boolean(favorites[item.id]);
  const isCopied = copiedId === item.id;
  const title = lang === 'no' ? item.titleNo : item.titleEn;
  const promptPreview = lang === 'no' ? item.promptNo : item.promptEn;
  const tags = lang === 'no' ? item.tagsNo : item.tagsEn;
  const MediaIcon = item.mediaType === 'image' ? ImageIcon : Film;
  const previewPath = getPromptPreviewPath(item);
  const previewUrl =
    previewPath?.startsWith('http') || previewPath?.startsWith('/')
      ? previewPath
      : `${import.meta.env.BASE_URL}${previewPath || ''}`;
  return (
    <article
      key={item.id}
      className="rounded-2xl bg-[#0D101A] border border-white/[0.08] hover:border-indigo-400/40 overflow-hidden flex flex-col transition group"
    >
      <PromptPreviewImage
        src={previewUrl}
        alt={lang === 'no' ? item.titleNo : item.titleEn}
        allowFallback={hasIndividualPreview(item)}
        fallbackSrc={
          getCategoryPreviewPath(item.categoryId)
            ? `${import.meta.env.BASE_URL}${getCategoryPreviewPath(item.categoryId)}`
            : null
        }
      />

      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-mono px-1.5 py-0.5 rounded border backdrop-blur-md ${
              item.mediaType === 'image'
                ? 'bg-sky-500/20 text-sky-200 border-sky-400/30'
                : 'bg-violet-500/20 text-violet-200 border-violet-400/30'
            }`}
          >
            <MediaIcon className="w-3 h-3" />
            {item.mediaType === 'image' ? t('Bilde', 'Image') : t('Video', 'Video')}
          </span>
          <span
            className={`text-[11px] font-mono px-1.5 py-0.5 rounded border backdrop-blur-md ${DIFFICULTY_STYLE[item.difficulty]}`}
          >
            {DIFFICULTY_LABEL[item.difficulty][lang]}
          </span>
          <span className="text-[11px] text-zinc-400">
            {hasIndividualPreview(item)
              ? t('Eksempelbilde', 'Example image')
              : t('Kategoriillustrasjon', 'Category illustration')}
          </span>
          <button
            type="button"
            onClick={() => toggleFavorite(item.id)}
            aria-pressed={Boolean(favorites[item.id])}
            className="ml-auto p-1.5 rounded-lg bg-white/[0.05] text-zinc-300 hover:text-amber-300 transition shrink-0 [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:min-h-[44px] inline-flex items-center justify-center"
            aria-label={t('Favoritt', 'Favorite')}
            title={t('Favoritt', 'Favorite')}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-amber-300 text-amber-300' : ''}`} />
          </button>
        </div>

        <button onClick={() => setSelected(item)} className="text-left space-y-1.5 rounded-lg">
          <h3 className="text-sm font-semibold text-white leading-snug group-hover:text-indigo-200 transition">
            {title}
          </h3>
          <p className="text-[11px] text-zinc-400">
            {lang === 'no' ? item.categoryNo : item.categoryEn} ·{' '}
            {lang === 'no' ? item.subcategoryNo : item.subcategoryEn}
          </p>
          <p className="text-xs text-zinc-400 leading-relaxed line-clamp-3">{promptPreview}</p>
        </button>

        <div className="flex flex-wrap gap-1">
          {tags.slice(0, 4).map((tag) => (
            <button
              key={tag}
              onClick={() => setQuery(tag)}
              className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.07] text-zinc-400 hover:text-white hover:border-indigo-400/40 transition [@media(pointer:coarse)]:min-h-[44px]"
            >
              #{tag}
            </button>
          ))}
        </div>

        <div className="mt-auto flex items-center gap-1.5 pt-1">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleCopy(item)}
            className="flex-1 !font-medium text-zinc-300"
            icon={
              isCopied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )
            }
          >
            {isCopied ? t('Kopiert!', 'Copied!') : t('Kopier', 'Copy')}
          </Button>
          <Button
            size="sm"
            onClick={() => handleCardUse(item)}
            className="flex-1"
            icon={<Sparkles className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            {item.mediaType === 'image'
              ? t('Bruk i Studio', 'Use in Studio')
              : t('Bruk i Video', 'Use in Video')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSelected(item)}
            className="!font-medium text-zinc-300"
          >
            {t('Detaljer', 'Details')}
          </Button>
        </div>
      </div>
    </article>
  );
}
