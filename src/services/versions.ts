import type { StudioImageItem } from '../types/studio';
import { itemKind } from './itemKind';

export interface VersionGroup {
  /** Bildet alt begynte med. Det kan være slettet, og da er det ikke med i `versions`. */
  rootId: string;
  /** Eldste først. */
  versions: StudioImageItem[];
}

/**
 * Finner hvilket bilde hvert bilde kommer fra. Nye endringer har `rootId`. Eldre kjennes igjen
 * på at «før»-bildet er et annet bilde i biblioteket. Lagrede bilder blir ikke endret.
 */
export function findRoots(items: readonly StudioImageItem[]): Map<string, string> {
  const byId = new Map(items.map((item) => [item.id, item]));
  const needsUrl = items.some((item) => !item.rootId && item.compareBeforeUrl);
  const byUrl = new Map<string, StudioImageItem>();
  if (needsUrl) for (const item of items) if (!byUrl.has(item.imageUrl)) byUrl.set(item.imageUrl, item);

  const roots = new Map<string, string>();
  const rootOf = (item: StudioImageItem, seen: Set<string>): string => {
    const known = roots.get(item.id);
    if (known) return known;
    let root = item.id;
    if (!seen.has(item.id)) {
      seen.add(item.id);
      // Utkast til profilbilde er forslag side om side, ikke endringer av hverandre.
      const parent = item.rootId
        ? byId.get(item.rootId)
        : item.compareBeforeUrl && itemKind(item) !== 'portrait'
          ? byUrl.get(item.compareBeforeUrl)
          : undefined;
      if (parent && parent.id !== item.id) root = rootOf(parent, seen);
      else if (item.rootId) root = item.rootId;
    }
    roots.set(item.id, root);
    return root;
  };
  for (const item of items) rootOf(item, new Set());
  return roots;
}

/** Ett kort per bilde, i samme rekkefølge som i `items`: det som sist ble endret, kommer først. */
export function groupVersions(items: readonly StudioImageItem[]): VersionGroup[] {
  const roots = findRoots(items);
  const groups = new Map<string, StudioImageItem[]>();
  for (const item of items) {
    const root = roots.get(item.id)!;
    const group = groups.get(root);
    if (group) group.push(item);
    else groups.set(root, [item]);
  }
  return [...groups].map(([rootId, members]) => ({
    rootId,
    versions: members
      .map((item, index) => ({ item, index }))
      .sort((a, b) =>
        Number(b.item.id === rootId) - Number(a.item.id === rootId) ||
        a.item.createdAt.localeCompare(b.item.createdAt) ||
        b.index - a.index
      )
      .map(({ item }) => item),
  }));
}
