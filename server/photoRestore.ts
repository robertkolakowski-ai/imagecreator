import { RESTORE_PROMPTS, RESTORE_MODEL, type RestoreTask } from '../src/services/photoRestore/prompts';
import { getImageModelCostOre, getImageModelBlock, IMAGE_MODELS, isImageModelId, isPaidImageModel } from '../agents/studio-graph/imageModels';
import { isRequestPinAuthorized } from './auth';
import { generateViaCatalogModel } from './providers';

export interface PhotoRestoreInput {
  imageDataUrl: string;
  task: RestoreTask;
  seed: number;
  /** Modellen brukeren valgte. Uten den brukes standardmodellen når det finnes en nøkkel. */
  imageModel?: string;
  imageModelVariant?: string;
  falKey?: string;
  accessPin?: string;
}

export interface PhotoRestoreOutput {
  ok: boolean;
  /** Sant når ingen betalt nøkkel finnes. Da bruker nettleseren gratistjenestene. */
  useFreeModels?: boolean;
  imageUrl?: string;
  costOre?: number;
  errorMessage?: string;
}

export const RESTORE_MODEL_PRICE_ORE = getImageModelCostOre(RESTORE_MODEL.id, RESTORE_MODEL.variantId);

/** Reparerer eller fargelegger et gammelt bilde med den betalte modellen. */
export async function executePhotoRestore(input: PhotoRestoreInput): Promise<PhotoRestoreOutput> {
  if (!input.imageDataUrl?.startsWith('data:image/')) {
    return { ok: false, errorMessage: 'Bildet mangler. Velg det på nytt.' };
  }
  const masterPrompt = Object.hasOwn(RESTORE_PROMPTS, input.task) ? RESTORE_PROMPTS[input.task] : null;
  if (!masterPrompt) return { ok: false, errorMessage: 'Ukjent valg.' };

  if (input.imageModel === 'flux_free') return { ok: false, useFreeModels: true };
  const chosen = isImageModelId(input.imageModel) && isPaidImageModel(input.imageModel) ? input.imageModel : null;
  if (chosen && getImageModelBlock(chosen, { hasFalKey: true, hasOwnPhoto: true })) {
    return { ok: false, errorMessage: `${IMAGE_MODELS[chosen].name} kan ikke endre bilder. Velg en annen modell.` };
  }

  const falKey =
    input.falKey?.trim() ||
    (isRequestPinAuthorized(input.accessPin) ? process.env.FAL_KEY?.trim() : '') ||
    '';
  if (!falKey) {
    return chosen
      ? { ok: false, errorMessage: `${IMAGE_MODELS[chosen].name} trenger en nøkkel fra fal.ai. Legg den inn, eller velg gratis.` }
      : { ok: false, useFreeModels: true };
  }

  const result = await generateViaCatalogModel(
    {
      masterPrompt,
      width: 1024,
      height: 1024,
      seed: Math.abs(Math.floor(Number(input.seed) || 0)) % 2147483647,
      referenceImageDataUrl: input.imageDataUrl,
    },
    chosen ?? RESTORE_MODEL.id,
    chosen ? input.imageModelVariant : RESTORE_MODEL.variantId,
    falKey
  );
  return { ok: true, ...result };
}
