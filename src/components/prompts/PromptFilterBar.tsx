import {
  ChevronDown,
  Film,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  Search,
  Star,
  X,
} from 'lucide-react';
import { Button, Chip, Select } from '../ui';
import { PROMPT_CATEGORIES } from '../../data/promptLibrary/categories';
import type { PromptLibraryState } from './usePromptLibrary';
import { DIFFICULTY_LABEL } from './promptLibraryShared';
import type { MediaFilter } from './promptLibraryShared';

export function PromptFilterBar({ lib }: { lib: PromptLibraryState }) {
  const {
    lang,
    query,
    setQuery,
    mediaFilter,
    setMediaFilter,
    categoryId,
    setCategoryId,
    genre,
    setGenre,
    difficulty,
    setDifficulty,
    sort,
    setSort,
    onlyFavorites,
    setOnlyFavorites,
    searchRef,
    stats,
    allLoaded,
    getCategoryCount,
    results,
    genres,
    resetFilters,
    hasActiveFilters,
    t,
  } = lib;
  return (
    <>
      {/* Search */}
      <div className="mt-4 relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
          className="w-full bg-[#090B11] border border-white/[0.08] focus:border-indigo-400/60 rounded-xl pl-10 pr-10 py-3 text-sm text-zinc-100 placeholder:text-zinc-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 transition"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition"
            aria-label={t('Tøm søk', 'Clear search')}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div
        className="mt-3 flex flex-wrap items-center gap-2"
        aria-label={t('Finn interiør', 'Find interiors')}
      >
        <span className="text-xs text-zinc-400">{t('Interiør:', 'Interior:')}</span>
        {(lang === 'no'
          ? ['interiør', 'stue', 'kjøkken', 'soverom', 'bad', 'hjemmekontor']
          : ['interior', 'living room', 'kitchen', 'bedroom', 'bathroom', 'home office']
        ).map((room) => (
          <Button
            key={room}
            variant="secondary"
            size="sm"
            onClick={() => {
              resetFilters();
              setMediaFilter('image');
              setCategoryId('architecture');
              setQuery(room);
            }}
            className="font-normal text-zinc-200"
          >
            {room}
          </Button>
        ))}
      </div>

      {/* Media filter */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {[
          {
            id: 'all' as MediaFilter,
            label: t('Alle', 'All'),
            count: stats.total,
            icon: Layers,
          },
          {
            id: 'image' as MediaFilter,
            label: t('Bilde', 'Image'),
            count: stats.image,
            icon: ImageIcon,
          },
          {
            id: 'video' as MediaFilter,
            label: t('Video', 'Video'),
            count: stats.video,
            icon: Film,
          },
        ].map((m) => {
          const Icon = m.icon;
          const active = mediaFilter === m.id;
          return (
            <button
              key={m.id}
              onClick={() => setMediaFilter(m.id)}
              aria-pressed={active}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition [@media(pointer:coarse)]:min-h-[44px] ${
                active
                  ? 'bg-indigo-500/25 border-indigo-400/50 text-white'
                  : 'bg-[#090B11] border-white/[0.07] text-zinc-400 hover:text-white hover:border-white/15'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{m.label}</span>
              <span className="font-mono text-[11px]">{m.count}</span>
            </button>
          );
        })}

        <button
          onClick={() => setOnlyFavorites((v) => !v)}
          aria-pressed={onlyFavorites}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition ml-auto [@media(pointer:coarse)]:min-h-[44px] ${
            onlyFavorites
              ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
              : 'bg-[#090B11] border-white/[0.07] text-zinc-400 hover:text-white'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-amber-300 text-amber-300' : ''}`} />
          <span>{t('Favoritter', 'Favorites')}</span>
        </button>
      </div>

      {/* Category chips */}
      <div
        className="mt-3 flex gap-1.5 overflow-x-auto pb-2 -mx-1 px-1 [mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)]"
        role="group"
        aria-label={t('Kategorier', 'Categories')}
      >
        <Chip
          pressed={categoryId === 'all'}
          onClick={() => setCategoryId('all')}
          className={`shrink-0 whitespace-nowrap ${categoryId === 'all' ? '!bg-white !text-zinc-900 !border-white' : ''}`}
        >
          {t('Alle kategorier', 'All categories')}
        </Chip>
        {PROMPT_CATEGORIES.map((c) => {
          const active = categoryId === c.id;
          return (
            <Chip
              key={c.id}
              pressed={active}
              onClick={() => setCategoryId(active ? 'all' : c.id)}
              className="shrink-0 whitespace-nowrap"
            >
              {lang === 'no' ? c.labelNo : c.labelEn}
              <span className="font-mono text-[11px]">{getCategoryCount(c.id)}</span>
            </Chip>
          );
        })}
      </div>

      {/* Secondary filters */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="relative">
          <Select
            value={genre}
            aria-label={t('Filtrer på sjanger', 'Filter by genre')}
            onChange={(e) => setGenre(e.target.value)}
            className="appearance-none text-xs text-zinc-200 py-2 rounded-xl bg-[#090B11]"
          >
            <option value="all">{t('Alle sjangre', 'All genres')}</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </Select>
          <ChevronDown
            className="w-3.5 h-3.5 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        </div>

        <div className="relative">
          <Select
            value={difficulty}
            aria-label={t('Filtrer på vanskelighetsgrad', 'Filter by difficulty')}
            onChange={(e) => setDifficulty(e.target.value)}
            className="appearance-none text-xs text-zinc-200 py-2 rounded-xl bg-[#090B11]"
          >
            <option value="all">{t('Alle nivåer', 'All levels')}</option>
            <option value="enkel">{DIFFICULTY_LABEL.enkel[lang]}</option>
            <option value="middels">{DIFFICULTY_LABEL.middels[lang]}</option>
            <option value="avansert">{DIFFICULTY_LABEL.avansert[lang]}</option>
          </Select>
          <ChevronDown
            className="w-3.5 h-3.5 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        </div>

        <div className="relative">
          <Select
            value={sort}
            aria-label={t('Sorter prompter', 'Sort prompts')}
            onChange={(e) => setSort(e.target.value as 'relevance' | 'title' | 'difficulty')}
            className="appearance-none text-xs text-zinc-200 py-2 rounded-xl bg-[#090B11]"
          >
            <option value="relevance">{t('Sortering: Relevans', 'Sort: Relevance')}</option>
            <option value="title">{t('Sortering: A–Å', 'Sort: A–Z')}</option>
            <option value="difficulty">
              {t('Sortering: Enkel → Avansert', 'Sort: Easy → Advanced')}
            </option>
          </Select>
          <ChevronDown
            className="w-3.5 h-3.5 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        </div>

        {hasActiveFilters && (
          <Button
            variant="secondary"
            size="sm"
            onClick={resetFilters}
            icon={<RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />}
            className="font-normal text-zinc-300"
          >
            {t('Nullstill', 'Reset')}
          </Button>
        )}

        <span className="ml-auto text-xs text-zinc-400 font-mono">
          {results.length} / {stats.total}
          {!allLoaded && <span className="sr-only"> {t('laster', 'loading')}</span>}
        </span>
      </div>
    </>
  );
}
