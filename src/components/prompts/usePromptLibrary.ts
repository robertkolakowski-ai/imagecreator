import { useEffect, useMemo, useRef, useState } from 'react';
import { PROMPT_CATEGORIES } from '../../data/promptLibrary/categories';
import { applyPromptVariables } from '../../data/promptLibrary/helpers';
import { searchPromptLibrary } from '../../data/promptLibrary/search';
import { loadCategoryPrompts } from '../../data/promptLibrary/lazy';
import type { PromptCatalogItem } from '../../types/promptLibrary';
import type { Lang, MediaFilter, SortMode } from './promptLibraryShared';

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

interface UsePromptLibraryOptions {
  onUseInStudio: (item: PromptCatalogItem, filledPrompt: string) => void;
  onUseInVideo: (item: PromptCatalogItem, filledPrompt: string) => void;
}

export function usePromptLibrary({ onUseInStudio, onUseInVideo }: UsePromptLibraryOptions) {
  const [lang, setLang] = useState<Lang>('no');
  const [query, setQuery] = useState('');
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');
  const [categoryId, setCategoryId] = useState<string>('all');
  const [genre, setGenre] = useState<string>('all');
  const [difficulty, setDifficulty] = useState<string>('all');
  const [sort, setSort] = useState<SortMode>('relevance');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, setFavorites] = useState<Record<string, boolean>>(loadFavorites);
  const [selected, setSelected] = useState<PromptCatalogItem | null>(null);
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [detailCopied, setDetailCopied] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  // Kategoridata lastes på forespørsel (egen chunk per kategori)
  const [loadedByCategory, setLoadedByCategory] = useState<Record<string, PromptCatalogItem[]>>({});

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
  const stats = useMemo(() => {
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

  // Tastatur: "/" fokuserer søkefeltet (aldri mens man skriver, eller når en dialog er åpen). Esc lukkes av Dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || selected) return;
      const el = document.activeElement as HTMLElement | null;
      const tag = (el?.tagName || '').toLowerCase();
      if (
        el === searchRef.current ||
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        el?.isContentEditable
      )
        return;
      e.preventDefault();
      searchRef.current?.focus();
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
    [
      PROMPT_LIBRARY,
      query,
      mediaFilter,
      categoryId,
      genre,
      difficulty,
      onlyFavorites,
      favorites,
      sort,
    ]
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

  return {
    lang,
    setLang,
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
    favorites,
    toggleFavorite,
    selected,
    setSelected,
    variableValues,
    setVariableValues,
    copiedId,
    detailCopied,
    searchRef,
    stats,
    allLoaded,
    getCategoryCount,
    results,
    genres,
    filledPreview,
    handleCopy,
    handleUse,
    handleCardUse,
    resetFilters,
    hasActiveFilters,
    t,
  };
}

export type PromptLibraryState = ReturnType<typeof usePromptLibrary>;
