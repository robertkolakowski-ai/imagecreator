import { QUALITY_TIERS } from '../agents/studio-graph/catalog';
import { getImageModelCostOre, isImageModelId, isPaidImageModel } from '../agents/studio-graph/imageModels';
import { type PhotoRestoreInput, RESTORE_MODEL_PRICE_ORE } from './photoRestore';
import type { ServerGenerateInput } from './providers';
import { KLING_PRICE_NOK, LTX_PRICE_NOK, REMOVE_BG_PRICE_ORE, type VideoGenerateInput } from './studioTools';

/** Antatt pris hos fal.ai før jobben starter. 0 betyr at betalt nøkkel ikke brukes. */
export function generatePriceOre(input: Partial<ServerGenerateInput>): number {
  const { imageModel, catalogModel, qualityTier = 'free' } = input;
  if (isPaidImageModel(imageModel)) return getImageModelCostOre(imageModel, catalogModel?.variantId);
  if (imageModel === 'flux_free' || qualityTier === 'free') return 0;
  const tierOre = QUALITY_TIERS[qualityTier]?.costOre ?? 0;
  const autoModel = input.referenceImageDataUrl ? undefined : catalogModel?.id;
  return isPaidImageModel(autoModel)
    ? Math.max(tierOre, getImageModelCostOre(autoModel, catalogModel?.variantId))
    : tierOre;
}

export function restorePriceOre(input: Partial<PhotoRestoreInput>): number {
  const { imageModel, imageModelVariant } = input;
  if (imageModel === 'flux_free') return 0;
  return isImageModelId(imageModel) && isPaidImageModel(imageModel)
    ? getImageModelCostOre(imageModel, imageModelVariant)
    : RESTORE_MODEL_PRICE_ORE;
}

export function videoPriceOre(input: Partial<VideoGenerateInput>): number {
  if (input.engine === 'kling_fal') return KLING_PRICE_NOK * 100;
  return input.engine === 'ltx_fal' ? LTX_PRICE_NOK * 100 : 0;
}

export const removeBgPriceOre = () => REMOVE_BG_PRICE_ORE;
