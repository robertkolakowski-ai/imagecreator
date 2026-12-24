import type { StudioImageItem } from '../types/studio';

export interface DeletedItem {
  item: StudioImageItem;
  index: number;
}

/** Setter slettede bilder tilbake på plassen sin, sist slettet først. */
export function restoreDeletedItems(
  items: StudioImageItem[],
  deleted: DeletedItem[]
): StudioImageItem[] {
  const restored = [...items];
  for (const { item, index } of [...deleted].reverse()) {
    if (restored.some((existing) => existing.id === item.id)) continue;
    restored.splice(index, 0, item);
  }
  return restored;
}
