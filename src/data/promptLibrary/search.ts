import type { PromptCatalogItem, PromptMediaType } from '../../types/promptLibrary';

export type PromptSortMode = 'relevance' | 'title' | 'difficulty';

export interface PromptSearchOptions {
  query?: string;
  mediaType?: PromptMediaType | 'all';
  categoryId?: string | 'all';
  genre?: string | 'all';
  difficulty?: string | 'all';
  onlyFavorites?: boolean;
  favoriteIds?: Record<string, boolean>;
  sort?: PromptSortMode;
}

const NO_CHAR_MAP: Record<string, string> = {
  'æ': 'ae',
  'ø': 'o',
  'å': 'a',
  'é': 'e',
  'è': 'e',
  'ê': 'e',
  'á': 'a',
  'à': 'a',
  'ä': 'a',
  'ö': 'o',
  'ü': 'u',
};

function foldChar(ch: string): string {
  const lower = ch.toLowerCase();
  return NO_CHAR_MAP[lower] ?? lower;
}

export function normalizeSearchText(input: string): string {
  const folded = Array.from(input || '')
    .map(foldChar)
    .join('');
  return folded
    .toLowerCase()
    .replace(/[^a-z0-9\s\-_/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SYNONYMS: Array<[RegExp, string]> = [
  [/\bportrett\b/g, ' portrait headshot profilbilde '],
  [/\bprofilbilde\b/g, ' profile picture headshot portrett linkedin '],
  [/\bheadshot\b/g, ' portrett profilbilde linkedin '],
  [/\bproduktfoto\b/g, ' product photo packshot ecommerce '],
  [/\bprodukt\b/g, ' product packshot '],
  [/\bpackshot\b/g, ' produktfoto product '],
  [/\bnærbilde\b/g, ' closeup close-up macro '],
  [/\bclose ?up\b/g, ' nærbilde macro '],
  [/\bmakro\b/g, ' macro nærbilde closeup '],
  [/\bkveldslys\b/g, ' golden hour kveldssol '],
  [/\bgolden hour\b/g, ' kveldslys gyllen time '],
  [/\barkitektur\b/g, ' architecture interior eiendom '],
  [/\beiendom\b/g, ' real estate architecture interiør '],
  [/\binteriør\b/g, ' interior arkitektur '],
  [/\bmatfoto\b/g, ' food photo restaurant '],
  [/\bmat\b/g, ' food '],
  [/\breklame\b/g, ' ad advertisement campaign annonse '],
  [/\bannonse\b/g, ' ad advertisement reklame campaign '],
  [/\bvideo\b/g, ' film motion cinematic '],
  [/\bkinematisk\b/g, ' cinematic film '],
  [/\blogo\b/g, ' brand branding emblem merkevare '],
  [/\bmerkevare\b/g, ' brand logo branding '],
  [/\bklær\b/g, ' fashion apparel clothing mote '],
  [/\bmote\b/g, ' fashion editorial '],
  [/\bbryllup\b/g, ' wedding '],
  [/\breise\b/g, ' travel tourism '],
  [/\bnatur\b/g, ' nature landscape outdoor '],
  [/\blandskap\b/g, ' landscape nature '],
  [/\bdyr\b/g, ' animal pet wildlife '],
  [/\banime\b/g, ' manga animasjon '],
  [/\b3d\b/g, ' 3d render pixar stylized '],
  [/\blinkedin\b/g, ' profilbilde business headshot portrett '],
];

export function buildPromptSearchHaystack(item: PromptCatalogItem): string {
  const raw = [
    item.id,
    item.mediaType,
    item.categoryId,
    item.categoryNo,
    item.categoryEn,
    item.subcategoryNo,
    item.subcategoryEn,
    item.titleNo,
    item.titleEn,
    item.promptNo,
    item.promptEn,
    item.negativePromptNo || '',
    item.negativePromptEn || '',
    ...(item.tagsNo || []),
    ...(item.tagsEn || []),
    ...(item.useCasesNo || []),
    ...(item.useCasesEn || []),
    item.genre,
    item.recommendedTier || '',
    item.aspectRatio || '',
    item.lens || '',
    item.lighting || '',
    item.specialistModel || '',
    ...(item.variables || []).flatMap((v) => [v.key, v.labelNo, v.labelEn, v.exampleNo, v.exampleEn]),
    item.notesNo || '',
    item.notesEn || '',
  ].join(' ');

  let normalized = normalizeSearchText(raw);
  for (const [pattern, replacement] of SYNONYMS) {
    if (pattern.test(normalized)) {
      normalized += replacement;
    }
    // reset regex lastIndex for global patterns
    pattern.lastIndex = 0;
  }
  return normalizeSearchText(normalized);
}

function scorePrompt(item: PromptCatalogItem, haystack: string, query: string): number {
  const q = normalizeSearchText(query);
  if (!q) return 1;

  const tokens = q.split(' ').filter(Boolean);
  if (tokens.length === 0) return 1;

  let score = 0;
  const title = normalizeSearchText(`${item.titleNo} ${item.titleEn}`);
  const tags = normalizeSearchText(
    [...(item.tagsNo || []), ...(item.tagsEn || []), ...(item.useCasesNo || []), ...(item.useCasesEn || [])].join(' ')
  );
  const category = normalizeSearchText(
    `${item.categoryNo} ${item.categoryEn} ${item.subcategoryNo} ${item.subcategoryEn}`
  );
  const prompt = normalizeSearchText(`${item.promptNo} ${item.promptEn}`);

  for (const token of tokens) {
    if (title.includes(token)) score += 8;
    if (tags.includes(token)) score += 5;
    if (category.includes(token)) score += 4;
    if (item.id.toLowerCase().includes(token)) score += 3;
    if (prompt.includes(token)) score += 2;
    if (haystack.includes(token)) score += 1;
  }

  // Bonus for exact phrase
  if (tokens.length > 1 && haystack.includes(q)) score += 10;

  // All tokens must be present somewhere
  const allPresent = tokens.every((t) => haystack.includes(t));
  if (!allPresent) return 0;

  return score;
}

const DIFFICULTY_RANK: Record<string, number> = {
  enkel: 0,
  middels: 1,
  avansert: 2,
};

function sortItems(
  items: PromptCatalogItem[],
  sort: PromptSortMode,
  scored?: Array<{ item: PromptCatalogItem; score: number }>
): PromptCatalogItem[] {
  if (sort === 'title') {
    return [...items].sort((a, b) =>
      a.titleNo.localeCompare(b.titleNo, 'nb')
    );
  }
  if (sort === 'difficulty') {
    return [...items].sort(
      (a, b) =>
        (DIFFICULTY_RANK[a.difficulty] ?? 1) -
          (DIFFICULTY_RANK[b.difficulty] ?? 1) ||
        a.titleNo.localeCompare(b.titleNo, 'nb')
    );
  }
  if (scored) {
    return scored
      .sort(
        (a, b) =>
          b.score - a.score ||
          a.item.titleNo.localeCompare(b.item.titleNo, 'nb')
      )
      .map((x) => x.item);
  }
  return items;
}

export function searchPromptLibrary(
  items: PromptCatalogItem[],
  options: PromptSearchOptions = {}
): PromptCatalogItem[] {
  const {
    query = '',
    mediaType = 'all',
    categoryId = 'all',
    genre = 'all',
    difficulty = 'all',
    onlyFavorites = false,
    favoriteIds = {},
    sort = 'relevance',
  } = options;

  const q = query.trim();

  const filtered = items
    .filter((item) => item.status === 'active')
    .filter((item) => (mediaType === 'all' ? true : item.mediaType === mediaType))
    .filter((item) => (categoryId === 'all' ? true : item.categoryId === categoryId))
    .filter((item) => (genre === 'all' ? true : item.genre === genre))
    .filter((item) => (difficulty === 'all' ? true : item.difficulty === difficulty))
    .filter((item) => (onlyFavorites ? Boolean(favoriteIds[item.id]) : true));

  if (!q) return sortItems(filtered, sort);

  const scored = filtered
    .map((item) => {
      const haystack = buildPromptSearchHaystack(item);
      return { item, score: scorePrompt(item, haystack, q) };
    })
    .filter((x) => x.score > 0);

  if (sort !== 'relevance') {
    return sortItems(
      scored.map((x) => x.item),
      sort
    );
  }
  return sortItems([], sort, scored);
}

export function getPromptLibraryStats(items: PromptCatalogItem[]): {
  total: number;
  image: number;
  video: number;
  categories: number;
} {
  const active = items.filter((i) => i.status === 'active');
  return {
    total: active.length,
    image: active.filter((i) => i.mediaType === 'image').length,
    video: active.filter((i) => i.mediaType === 'video').length,
    categories: new Set(active.map((i) => i.categoryId)).size,
  };
}

export function getPromptCategories(items: PromptCatalogItem[]): Array<{ id: string; labelNo: string; labelEn: string; count: number }> {
  const map = new Map<string, { id: string; labelNo: string; labelEn: string; count: number }>();
  for (const item of items) {
    const existing = map.get(item.categoryId);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(item.categoryId, {
        id: item.categoryId,
        labelNo: item.categoryNo,
        labelEn: item.categoryEn,
        count: 1,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.labelNo.localeCompare(b.labelNo, 'nb'));
}
