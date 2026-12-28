import { ASPECT_RATIOS } from '@agents/studio-graph/catalog';
import { executeStudioGraph } from '@agents/studio-graph/executeStudioGraph';
import type { AspectRatioId } from '@agents/types';
import { UserError } from './errors';
import { DEFAULT_DARKROOM, type StudioImageItem } from '../types/studio';

/** Største side på bildet som lagres. Stort nok til utskrift, lite nok til å lagres i nettleseren. */
const MAX_SIDE = 2560;

export function closestAspectRatio(width: number, height: number): AspectRatioId {
  const target = Math.log(width / height);
  const distance = (id: AspectRatioId) =>
    Math.abs(Math.log(ASPECT_RATIOS[id].width / ASPECT_RATIOS[id].height) - target);
  return (Object.keys(ASPECT_RATIOS) as AspectRatioId[]).reduce((best, id) =>
    distance(id) < distance(best) ? id : best
  );
}

async function readImage(file: File): Promise<{ dataUrl: string; width: number; height: number }> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new UserError('Kunne ikke lese bildet. Prøv en JPG- eller PNG-fil.'));
      img.src = url;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    // PNG kan ha gjennomsiktig bakgrunn, som ville blitt svart i JPG.
    const dataUrl =
      file.type === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.94);
    return { dataUrl, width: canvas.width, height: canvas.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Gjør et opplastet bilde til et vanlig bilde i biblioteket, så alle verktøyene virker på det. */
export async function createUploadedItem(file: File): Promise<StudioImageItem> {
  const { dataUrl, width, height } = await readImage(file);
  const title = file.name.replace(/\.[^.]+$/, '').slice(0, 48) || 'Eget bilde';
  const aspectRatio = closestAspectRatio(width, height);
  const graphTrace = executeStudioGraph({
    prompt: title,
    genre: 'photorealism',
    qualityTier: 'free',
    aspectRatio,
    lens: 'auto',
    lighting: 'auto',
    specialistModel: 'auto',
    magicPrompt: false,
    creativity: 4.5,
    batchCount: 1,
  });
  return {
    id: `upload-${Date.now()}`,
    title,
    promptNo: title,
    masterPrompt: '',
    negativePrompt: '',
    imageUrl: dataUrl,
    genre: 'photorealism',
    qualityTier: 'free',
    aspectRatio,
    width,
    height,
    lens: 'auto',
    lighting: 'auto',
    seed: graphTrace.resolvedSeed,
    costNok: 0,
    costOre: 0,
    modelLabel: 'Eget bilde',
    providerUsed: 'Eget bilde',
    createdAt: new Date().toISOString(),
    isFavorite: false,
    graphTrace,
    darkroom: { ...DEFAULT_DARKROOM, sharpness: 0 },
  };
}
