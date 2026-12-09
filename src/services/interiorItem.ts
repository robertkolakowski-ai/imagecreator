import type { StudioImageItem } from '../types/studio';

/** Reserve for eldre lagrede bilder uten `isInterior`-flagg. */
const LEGACY_INTERIOR_TEXT =
  /interi|stue|kjøkken|soverom|\bbad(et)?\b|\brom(met)?\b|møbl|sofa|living room|bedroom|kitchen|furnish/i;

/** Er bildet laget fra en interiørbrief? Bruker flagget når det finnes, ellers tekstheuristikk. */
export function isInteriorItem(item: StudioImageItem): boolean {
  if (typeof item.isInterior === 'boolean') return item.isInterior;
  return (
    item.genre === 'architecture' &&
    LEGACY_INTERIOR_TEXT.test(`${item.promptNo} ${item.masterPrompt ?? ''}`)
  );
}
