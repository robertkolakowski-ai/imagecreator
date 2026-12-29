export type RestoreTask = 'repair' | 'colorize';

export const RESTORE_MODEL = { id: 'nano_banana', variantId: '2k' } as const;

const KEEP =
  "Keep every person's identity, face, expression, age, hair, body, pose and clothing exactly as in the photo. " +
  'Do not add, remove or beautify anyone. Keep all text, the framing and the composition unchanged.';

/** Faste instrukser. De går rett til modellen, uten oversettelse eller tillegg. */
export const RESTORE_PROMPTS: Record<RestoreTask, string> = {
  repair:
    'Restore this old photograph. Remove scratches, stains, creases, dust and paper texture, repair fading, and fill damaged areas to match their surroundings. ' +
    'If it is a phone picture of a print, also remove glare, reflections, uneven light and color casts. ' +
    'If it is small, blurry or grainy, reduce noise and bring back clear contrast and as much sharpness as the photo supports, in the background as well as in the people. ' +
    `This is a restoration, not a new picture. ${KEEP} ` +
    'Where a face is unclear, leave it soft instead of inventing features. If the photo is black and white, keep it black and white.',
  colorize:
    `Colorize this old photograph with natural, muted colors that fit the period. Change only the color. ${KEEP} ` +
    'Color the whole picture from edge to edge, not only the people: skin, hair, clothes, walls, furniture, ground, plants, water and sky. ' +
    'No part may stay grey or sepia unless it really was that color.',
};
