/// <reference types="vite/client" />
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Film,
  Heart,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { PROMPT_CATEGORIES } from '../data/promptLibrary/categories';
import { applyPromptVariables } from '../data/promptLibrary/helpers';
import { searchPromptLibrary } from '../data/promptLibrary/search';
import { loadCategoryPrompts } from '../data/promptLibrary/lazy';
import { getPromptPreviewPath, getCategoryPreviewPath, hasIndividualPreview } from '../data/promptLibrary/previews';
import type {
  PromptCatalogItem,
  PromptDifficulty,
  PromptMediaType,
} from '../types/promptLibrary';

interface PromptLibraryViewProps {
  onUseInStudio: (item: PromptCatalogItem, filledPrompt: string) => void;
  onUseInVideo: (item: PromptCatalogItem, filledPrompt: string) => void;
}

type Lang = 'no' | 'en';
type MediaFilter = PromptMediaType | 'all';

const FAVORITES_KEY = 'imagecreator_prompt_favorites_v1';

function loadFavorites(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function saveFavorites(favs: Record<string, boolean>) {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
  } catch {
    // Ignorer
  }
}

const DIFFICULTY_LABEL: Record<PromptDifficulty, { no: string; en: string }> = {
  enkel: { no: 'Enkel', en: 'Easy' },
  middels: { no: 'Middels', en: 'Medium' },
  avansert: { no: 'Avansert', en: 'Advanced' },
};

const DIFFICULTY_STYLE: Record<PromptDifficulty, string> = {
  enkel: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
  middels: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
  avansert: 'bg-rose-500/15 text-rose-300 border-rose-500/25',
};

export const PromptLibraryView: React.FC<PromptLibraryViewProps> = ({
  onUseInStudio,
  onUseInVideo,
}) => {
  const [lang, setLang] = useState<Lang>('no');
  const [query, setQuery] = useState('');
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');
  const [categoryId, setCategoryId] = useState<string>('all');
  const [genre, setGenre] = useState<string>('all');
  const [difficulty, setDifficulty] = useState<string>('all');
  const [sort, setSort] = useState<'relevance' | 'title' | 'difficulty'>(
    'relevance'
  );
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, setFavorites] = useState<Record<string, boolean>>(
    loadFavorites
  );
  const [selected, setSelected] = useState<PromptCatalogItem | null>(null);
  const [variableValues, setVariableValues] = useState<Record<string, string>>(
    {}
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [detailCopied, setDetailCopied] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  // Kategoridata lastes på forespørsel (egen chunk per kategori)
  const [loadedByCategory, setLoadedByCategory] = useState<
    Record<string, PromptCatalogItem[]>
  >({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Første kategori først (rask første visning), resten i bakgrunnen
      for (const c of PROMPT_CATEGORIES) {
        const items = await loadCategoryPrompts(c.id);
        if (cancelled) return;
        setLoadedByCategory((prev) => ({ ...prev, [c.id]: items }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const PROMPT_LIBRARY = useMemo(
    () => PROMPT_CATEGORIES.flatMap((c) => loadedByCategory[c.id] ?? []),
    [loadedByCategory]
  );
  const allLoaded = PROMPT_CATEGORIES.every((c) => loadedByCategory[c.id]);
  const PROMPT_LIBRARY_STATS = useMemo(() => {
    const fmt = (n: number) => (allLoaded ? String(n) : '…');
    return {
      total: fmt(PROMPT_LIBRARY.length),
      image: fmt(PROMPT_LIBRARY.filter((p) => p.mediaType === 'image').length),
      video: fmt(PROMPT_LIBRARY.filter((p) => p.mediaType === 'video').length),
    };
  }, [PROMPT_LIBRARY, allLoaded]);
  const getCategoryCount = (id: string): string =>
    loadedByCategory[id] ? String(loadedByCategory[id].length) : '…';

  useEffect(() => {
    saveFavorites(favorites);
  }, [favorites]);

  // Reset variable inputs when a new prompt is opened
  useEffect(() => {
    setVariableValues({});
    setDetailCopied(false);
  }, [selected?.id]);

  // Keyboard: "/" focuses search, Esc closes detail
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== searchRef.current) {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
          e.preventDefault();
          searchRef.current?.focus();
        }
      }
      if (e.key === 'Escape' && selected) setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const results = useMemo(
    () =>
      searchPromptLibrary(PROMPT_LIBRARY, {
        query,
        mediaType: mediaFilter,
        categoryId,
        genre,
        difficulty,
        onlyFavorites,
        favoriteIds: favorites,
        sort,
      }),
    [PROMPT_LIBRARY, query, mediaFilter, categoryId, genre, difficulty, onlyFavorites, favorites, sort]
  );

  const genres = useMemo(() => {
    const set = new Set<string>();
    for (const p of PROMPT_LIBRARY) set.add(p.genre);
    return Array.from(set).sort();
  }, [PROMPT_LIBRARY]);

  const filledPreview = useMemo(() => {
    if (!selected) return '';
    return applyPromptVariables(selected, variableValues, lang);
  }, [selected, variableValues, lang]);

  const handleCopy = async (item: PromptCatalogItem, text?: string) => {
    const toCopy = text ?? applyPromptVariables(item, {}, lang);
    try {
      await navigator.clipboard.writeText(toCopy);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = toCopy;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(item.id);
    setDetailCopied(true);
    window.setTimeout(() => {
      setCopiedId(null);
      setDetailCopied(false);
    }, 1600);
  };

  const handleUse = (item: PromptCatalogItem) => {
    const filled = applyPromptVariables(item, variableValues, lang);
    if (item.mediaType === 'image') {
      onUseInStudio(item, filled);
    } else {
      onUseInVideo(item, filled);
    }
  };

  const handleCardUse = (item: PromptCatalogItem) => {
    const filled = applyPromptVariables(item, {}, lang);
    if (item.mediaType === 'image') onUseInStudio(item, filled);
    else onUseInVideo(item, filled);
  };

  const resetFilters = () => {
    setQuery('');
    setMediaFilter('all');
    setCategoryId('all');
    setGenre('all');
    setDifficulty('all');
    setOnlyFavorites(false);
    setSort('relevance');
  };

  const hasActiveFilters =
    query.trim() !== '' ||
    mediaFilter !== 'all' ||
    categoryId !== 'all' ||
    genre !== 'all' ||
    difficulty !== 'all' ||
    onlyFavorites;

  const t = (no: string, en: string) => (lang === 'no' ? no : en);

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-5">
      {/* Header */}
      <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#101423] via-[#0D101B] to-[#090B12] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
              <BookOpen className="w-3.5 h-3.5" />
              <span>{t('Promptbibliotek', 'Prompt library')}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
              {t(
                `${PROMPT_LIBRARY_STATS.total} profesjonelle prompter – start sterkt, tilpass raskt`,
                `${PROMPT_LIBRARY_STATS.total} professional prompts – start strong, customize fast`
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
                {PROMPT_LIBRARY_STATS.total} {t('prompter', 'prompts')}
              </span>
              <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-zinc-300">
                {PROMPT_LIBRARY_STATS.image} {t('bilde', 'image')}
              </span>
              <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-zinc-300">
                {PROMPT_LIBRARY_STATS.video} {t('video', 'video')}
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
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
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

        {/* Search */}
        <div className="mt-4 relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchRef}
            type="search"
            aria-label={t('Søk i promptbiblioteket', 'Search the prompt library')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(
              'Søk på norsk eller engelsk … f.eks. «portrett», «headshot», «produktfoto», «drone»  ( / )',
              'Search in Norwegian or English … e.g. "portrett", "headshot", "produktfoto", "drone"  ( / )'
            )}
            className="w-full bg-[#090B11] border border-white/[0.08] focus:border-indigo-400/60 rounded-xl pl-10 pr-10 py-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 transition"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-white/[0.06] transition"
              aria-label={t('Tøm søk', 'Clear search')}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2" aria-label={t('Finn interiør', 'Find interiors')}>
          <span className="text-xs text-zinc-400">{t('Interiør:', 'Interior:')}</span>
          {(lang === 'no' ? ['interiør', 'stue', 'kjøkken', 'soverom', 'bad', 'hjemmekontor'] : ['interior', 'living room', 'kitchen', 'bedroom', 'bathroom', 'home office']).map((room) => (
            <button key={room} type="button" onClick={() => { resetFilters(); setMediaFilter('image'); setCategoryId('architecture'); setQuery(room); }} className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/10">{room}</button>
          ))}
        </div>

        {/* Media filter */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {(
            [
              {
                id: 'all' as MediaFilter,
                label: t('Alle', 'All'),
                count: PROMPT_LIBRARY_STATS.total,
                icon: Layers,
              },
              {
                id: 'image' as MediaFilter,
                label: t('Bilde', 'Image'),
                count: PROMPT_LIBRARY_STATS.image,
                icon: ImageIcon,
              },
              {
                id: 'video' as MediaFilter,
                label: t('Video', 'Video'),
                count: PROMPT_LIBRARY_STATS.video,
                icon: Film,
              },
            ]
          ).map((m) => {
            const Icon = m.icon;
            const active = mediaFilter === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setMediaFilter(m.id)}
                aria-pressed={active}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition ${
                  active
                    ? 'bg-indigo-500/25 border-indigo-400/50 text-white'
                    : 'bg-[#090B11] border-white/[0.07] text-zinc-400 hover:text-white hover:border-white/15'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{m.label}</span>
                <span className="font-mono text-[10px] opacity-70">
                  {m.count}
                </span>
              </button>
            );
          })}

          <button
            onClick={() => setOnlyFavorites((v) => !v)}
            aria-pressed={onlyFavorites}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition ml-auto ${
              onlyFavorites
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                : 'bg-[#090B11] border-white/[0.07] text-zinc-400 hover:text-white'
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-amber-300 text-amber-300' : ''}`}
            />
            <span>{t('Favoritter', 'Favorites')}</span>
          </button>
        </div>

        {/* Category chips */}
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          <button
            onClick={() => setCategoryId('all')}
            aria-pressed={categoryId === 'all'}
            className={`shrink-0 px-3 py-1.5 rounded-full border text-xs font-medium transition ${
              categoryId === 'all'
                ? 'bg-white text-zinc-900 border-white'
                : 'bg-[#090B11] border-white/[0.08] text-zinc-400 hover:text-white'
            }`}
          >
            {t('Alle kategorier', 'All categories')}
          </button>
          {PROMPT_CATEGORIES.map((c) => {
            const active = categoryId === c.id;
            const count = getCategoryCount(c.id);
            return (
              <button
                key={c.id}
                onClick={() => setCategoryId(active ? 'all' : c.id)}
                aria-pressed={active}
                className={`shrink-0 px-3 py-1.5 rounded-full border text-xs font-medium transition ${
                  active
                    ? 'bg-indigo-600 border-indigo-400 text-white'
                    : 'bg-[#090B11] border-white/[0.08] text-zinc-400 hover:text-white hover:border-white/15'
                }`}
              >
                {lang === 'no' ? c.labelNo : c.labelEn}
                <span className="ml-1.5 font-mono text-[10px] opacity-70">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Secondary filters */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              value={genre}
              aria-label={t('Filtrer på sjanger', 'Filter by genre')}
              onChange={(e) => setGenre(e.target.value)}
              className="appearance-none bg-[#090B11] border border-white/[0.08] rounded-xl pl-3 pr-8 py-2 text-xs text-zinc-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 focus:border-indigo-400/60"
            >
              <option value="all">{t('Alle sjangre', 'All genres')}</option>
              {genres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={difficulty}
              aria-label={t('Filtrer på vanskelighetsgrad', 'Filter by difficulty')}
              onChange={(e) => setDifficulty(e.target.value)}
              className="appearance-none bg-[#090B11] border border-white/[0.08] rounded-xl pl-3 pr-8 py-2 text-xs text-zinc-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 focus:border-indigo-400/60"
            >
              <option value="all">{t('Alle nivåer', 'All levels')}</option>
              <option value="enkel">{DIFFICULTY_LABEL.enkel[lang]}</option>
              <option value="middels">{DIFFICULTY_LABEL.middels[lang]}</option>
              <option value="avansert">
                {DIFFICULTY_LABEL.avansert[lang]}
              </option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={sort}
              aria-label={t('Sorter prompter', 'Sort prompts')}
              onChange={(e) =>
                setSort(e.target.value as 'relevance' | 'title' | 'difficulty')
              }
              className="appearance-none bg-[#090B11] border border-white/[0.08] rounded-xl pl-3 pr-8 py-2 text-xs text-zinc-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 focus:border-indigo-400/60"
            >
              <option value="relevance">
                {t('Sortering: Relevans', 'Sort: Relevance')}
              </option>
              <option value="title">{t('Sortering: A–Å', 'Sort: A–Z')}</option>
              <option value="difficulty">
                {t('Sortering: Enkel → Avansert', 'Sort: Easy → Advanced')}
              </option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/[0.08] bg-[#090B11] text-xs text-zinc-400 hover:text-white transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t('Nullstill', 'Reset')}
            </button>
          )}

          <span className="ml-auto text-xs text-zinc-500 font-mono">
            {results.length} / {PROMPT_LIBRARY_STATS.total}{!allLoaded && <span className="sr-only"> {t('laster', 'loading')}</span>}
          </span>
        </div>
      </div>

      {/* Results */}
      {results.length === 0 && !allLoaded ? (
        <div role="status" className="rounded-2xl border border-white/[0.08] bg-[#0D101A] p-10 text-center text-sm text-zinc-400">
          {t('Laster prompter …', 'Loading prompts …')}
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#0D101A] p-10 text-center space-y-3">
          <Search className="w-8 h-8 text-zinc-600 mx-auto" />
          <p className="text-sm text-zinc-300 font-medium">
            {t('Ingen treff', 'No results')}
          </p>
          <p className="text-xs text-zinc-500 max-w-md mx-auto leading-relaxed">
            {t(
              'Prøv et annet søkeord (norsk eller engelsk), eller nullstill filtrene. Tips: «portrett», «produktfoto», «drone», «mat», «logo».',
              'Try another search term (Norwegian or English), or reset filters. Tip: "portrett", "produktfoto", "drone", "mat", "logo".'
            )}
          </p>
          <button
            onClick={resetFilters}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition"
          >
            {t('Nullstill alle filtre', 'Reset all filters')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {results.map((item) => {
            const isFav = Boolean(favorites[item.id]);
            const isCopied = copiedId === item.id;
            const title = lang === 'no' ? item.titleNo : item.titleEn;
            const promptPreview =
              lang === 'no' ? item.promptNo : item.promptEn;
            const tags = lang === 'no' ? item.tagsNo : item.tagsEn;
            const MediaIcon =
              item.mediaType === 'image' ? ImageIcon : Film;
            const previewPath = getPromptPreviewPath(item);
            const previewUrl = previewPath?.startsWith('http') || previewPath?.startsWith('/')
              ? previewPath : `${import.meta.env.BASE_URL}${previewPath || ''}`;
            return (
              <article
                key={item.id}
                className="rounded-2xl bg-[#0D101A] border border-white/[0.08] hover:border-indigo-400/40 overflow-hidden flex flex-col transition group"
              >
                <div className="w-full aspect-[4/3] bg-[#090B11] overflow-hidden">
                  <img
                    src={previewUrl}
                    alt={lang === 'no' ? item.titleNo : item.titleEn}
                    loading="lazy"
                    onError={(e) => {
                      const fallback = getCategoryPreviewPath(item.categoryId);
                      if (hasIndividualPreview(item) && fallback && !e.currentTarget.dataset.fallback) {
                        e.currentTarget.dataset.fallback = 'true';
                        e.currentTarget.src = `${import.meta.env.BASE_URL}${fallback}`;
                      } else {
                        e.currentTarget.style.visibility = 'hidden';
                      }
                    }}
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded border backdrop-blur-md ${
                        item.mediaType === 'image'
                          ? 'bg-sky-500/20 text-sky-200 border-sky-400/30'
                          : 'bg-violet-500/20 text-violet-200 border-violet-400/30'
                      }`}
                    >
                      <MediaIcon className="w-3 h-3" />
                      {item.mediaType === 'image'
                        ? t('Bilde', 'Image')
                        : t('Video', 'Video')}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded border backdrop-blur-md ${DIFFICULTY_STYLE[item.difficulty]}`}
                    >
                      {DIFFICULTY_LABEL[item.difficulty][lang]}
                    </span>
                  <span className="text-[11px] text-zinc-400">{hasIndividualPreview(item) ? t("Eksempelbilde", "Example image") : t("Kategoriillustrasjon", "Category illustration")}</span>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(item.id)}
                    aria-pressed={Boolean(favorites[item.id])}
                    className="ml-auto p-1.5 rounded-lg bg-white/[0.05] text-zinc-300 hover:text-amber-300 transition shrink-0"
                    aria-label={t('Favoritt', 'Favorite')}
                    title={t('Favoritt', 'Favorite')}
                  >
                    <Heart
                      className={`w-4 h-4 ${isFav ? 'fill-amber-300 text-amber-300' : ''}`}
                    />
                  </button>
                  </div>

                <button
                  onClick={() => setSelected(item)}
                  className="text-left space-y-1.5"
                >
                  <h3 className="text-sm font-semibold text-white leading-snug group-hover:text-indigo-200 transition">
                    {title}
                  </h3>
                  <p className="text-[11px] text-zinc-500">
                    {lang === 'no' ? item.categoryNo : item.categoryEn} ·{' '}
                    {lang === 'no' ? item.subcategoryNo : item.subcategoryEn}
                  </p>
                  <p className="text-xs text-zinc-400 leading-relaxed line-clamp-3">
                    {promptPreview}
                  </p>
                </button>

                <div className="flex flex-wrap gap-1">
                  {tags.slice(0, 4).map((tag) => (
                    <button
                      key={tag}
                      onClick={() => setQuery(tag)}
                      className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.07] text-zinc-400 hover:text-white hover:border-indigo-400/40 transition"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>

                <div className="mt-auto flex items-center gap-1.5 pt-1">
                  <button
                    onClick={() => handleCopy(item)}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-white/[0.08] bg-[#090B11] text-xs font-medium text-zinc-300 hover:text-white hover:border-white/20 transition"
                  >
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {isCopied ? t('Kopiert!', 'Copied!') : t('Kopier', 'Copy')}
                  </button>
                  <button
                    onClick={() => handleCardUse(item)}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {item.mediaType === 'image'
                      ? t('Bruk i Studio', 'Use in Studio')
                      : t('Bruk i Video', 'Use in Video')}
                  </button>
                  <button
                    onClick={() => setSelected(item)}
                    className="px-3 py-2 rounded-xl border border-white/[0.08] bg-[#090B11] text-xs font-medium text-zinc-300 hover:text-white transition"
                  >
                    {t('Detaljer', 'Details')}
                  </button>
                </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/70 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#0D101A] border border-white/[0.1] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-[#0D101A]/95 backdrop-blur border-b border-white/[0.07] px-5 py-4 flex items-start justify-between gap-3 z-10">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                      selected.mediaType === 'image'
                        ? 'bg-sky-500/15 text-sky-300 border-sky-500/25'
                        : 'bg-violet-500/15 text-violet-300 border-violet-500/25'
                    }`}
                  >
                    {selected.mediaType === 'image'
                      ? t('Bilde', 'Image')
                      : t('Video', 'Video')}
                  </span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${DIFFICULTY_STYLE[selected.difficulty]}`}
                  >
                    {DIFFICULTY_LABEL[selected.difficulty][lang]}
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-zinc-400">
                    {selected.id}
                  </span>
                </div>
                <h2 className="text-base font-semibold text-white leading-snug">
                  {lang === 'no' ? selected.titleNo : selected.titleEn}
                </h2>
                <p className="text-[11px] text-zinc-500">
                  {lang === 'no' ? selected.categoryNo : selected.categoryEn} ·{' '}
                  {lang === 'no'
                    ? selected.subcategoryNo
                    : selected.subcategoryEn}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => toggleFavorite(selected.id)}
                  aria-pressed={Boolean(favorites[selected.id])}
                  className="p-2 rounded-xl border border-white/[0.08] bg-[#090B11] text-zinc-400 hover:text-amber-300 transition"
                  aria-label={t('Favoritt', 'Favorite')}
                >
                  <Heart
                    className={`w-4 h-4 ${favorites[selected.id] ? 'fill-amber-300 text-amber-300' : ''}`}
                  />
                </button>
                <button
                  onClick={() => setSelected(null)}
                  className="p-2 rounded-xl border border-white/[0.08] bg-[#090B11] text-zinc-400 hover:text-white transition"
                  aria-label={t('Lukk', 'Close')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-5 py-4 space-y-5">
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
                          <span className="font-mono text-zinc-600">
                            {' '}
                            [{v.key}]
                          </span>
                        </span>
                        <input
                          value={variableValues[v.key] || ''}
                          onChange={(e) =>
                            setVariableValues((prev) => ({
                              ...prev,
                              [v.key]: e.target.value,
                            }))
                          }
                          placeholder={
                            lang === 'no' ? v.exampleNo : v.exampleEn
                          }
                          className="w-full bg-[#090B11] border border-white/[0.08] focus:border-indigo-400/60 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 transition"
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
                  <span className="text-[10px] font-mono text-zinc-500 uppercase">
                    {lang}
                  </span>
                </div>
                <div className="rounded-xl bg-[#090B11] border border-white/[0.08] p-3.5 text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap">
                  {filledPreview}
                </div>
                {(selected.negativePromptNo || selected.negativePromptEn) && (
                  <div className="rounded-xl bg-rose-500/[0.06] border border-rose-500/20 p-3.5 text-xs text-rose-200/90 leading-relaxed">
                    <span className="font-semibold">
                      {t('Unngå: ', 'Avoid: ')}
                    </span>
                    {lang === 'no'
                      ? selected.negativePromptNo
                      : selected.negativePromptEn}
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
                <h3 className="text-xs font-semibold text-white">
                  {t('Bruksområder', 'Use cases')}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {(lang === 'no'
                    ? selected.useCasesNo
                    : selected.useCasesEn
                  ).map((u) => (
                    <span
                      key={u}
                      className="text-[11px] px-2 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-zinc-300"
                    >
                      {u}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1 pt-1">
                  {(lang === 'no' ? selected.tagsNo : selected.tagsEn).map(
                    (tag) => (
                      <button
                        key={tag}
                        onClick={() => {
                          setQuery(tag);
                          setSelected(null);
                        }}
                        className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.07] text-zinc-400 hover:text-white transition"
                      >
                        #{tag}
                      </button>
                    )
                  )}
                </div>
                {(selected.notesNo || selected.notesEn) && (
                  <p className="text-[11px] text-zinc-500 leading-relaxed pt-1">
                    {lang === 'no' ? selected.notesNo : selected.notesEn}
                  </p>
                )}
              </section>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-2 pt-1 pb-2">
                <button
                  onClick={() => handleCopy(selected, filledPreview)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-white/[0.1] bg-[#090B11] text-xs font-semibold text-zinc-200 hover:text-white hover:border-white/25 transition"
                >
                  {detailCopied ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  {detailCopied ? t('Kopiert!', 'Copied!') : t('Kopier prompt', 'Copy prompt')}
                </button>
                <button
                  onClick={() => handleUse(selected)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white text-xs font-semibold transition shadow-lg shadow-indigo-500/25"
                >
                  <Sparkles className="w-4 h-4" />
                  {selected.mediaType === 'image'
                    ? t('Bruk i Skaperstudio', 'Use in Studio')
                    : t('Bruk i Video', 'Use in Video')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
