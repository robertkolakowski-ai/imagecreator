import type { StudioImageItem } from '../types/studio';

export type ItemKind = 'example' | 'made' | 'edited' | 'portrait' | 'uploaded';

/** Hvordan bildet ble til. Bilder fra før feltet `isPortrait` kjennes igjen på innstillingene Profilbilde bruker. */
export function itemKind(item: StudioImageItem): ItemKind {
  if (item.isShowcasePreset) return 'example';
  if (item.id.startsWith('upload-')) return 'uploaded';
  if (/^(edit|cal)-/.test(item.id)) return 'edited';
  if (
    item.isPortrait ??
    (item.genre === 'portrait' && item.aspectRatio === '4:5' && item.lens === '85mm-f1.4' && item.lighting === 'nordic-overcast')
  ) {
    return 'portrait';
  }
  return item.compareBeforeUrl ? 'edited' : 'made';
}
