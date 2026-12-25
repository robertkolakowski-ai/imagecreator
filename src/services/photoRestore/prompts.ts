export type RestoreTask = 'repair' | 'colorize';

export const RESTORE_MODEL = { id: 'nano_banana', variantId: '2k' } as const;

const KEEP =
  "Keep every person's identity, face, expression, age, hair, body, pose and clothing exactly as in the photo. " +
  'Do not add, remove or beautify anyone. Keep all text, the framing and the composition unchanged.';

/** Faste instrukser. De går rett til modellen, uten oversettelse eller tillegg. */
export const RESTORE_PROMPTS: Record<RestoreTask, string> = {
  repair:
    'Restore this old photograph. Remove scratches, stains, creases, dust and paper texture, repair fading, and fill damaged areas to match their surroundings. ' +
    `This is a restoration, not a new picture. ${KEEP} ` +
    'Where a face is unclear, leave it soft instead of inventing features. If the photo is black and white, keep it black and white.',
  colorize:
    `Colorize this old photograph with natural, muted colors that fit the period. Change only the color. ${KEEP}`,
};
