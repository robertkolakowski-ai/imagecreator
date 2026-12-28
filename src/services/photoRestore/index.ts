import { requestHeaders } from '../accountKeys';
import { CONNECTION_ERROR, UserError } from '../errors';
import type { ImageModelId } from '@agents/types';
import type { ProviderApiKeys } from '../../types/studio';
import { compressReferenceImageForServer, editImageWithFreeModels, inlineRemoteImage } from '../imageEngine';
import type { CleanSettings, Pixels } from './clean';
import { healSpot } from './heal';
import { RESTORE_PROMPTS, type RestoreTask } from './prompts';
import type { Corners } from './straighten';
import type { CleanRequest, CleanResponse } from './worker';

/** Nok til en god utskrift, og lite nok til at telefonen klarer det. */
const MAX_SIDE = 2200;

export interface Rendered {
  dataUrl: string;
  width: number;
  height: number;
}

async function readPixels(src: string): Promise<Pixels> {
  const img = new Image();
  if (!src.startsWith('data:') && !src.startsWith('/')) img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new UserError('Kunne ikke lese bildet. Prøv et annet.'));
    img.src = src;
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return { data: ctx.getImageData(0, 0, canvas.width, canvas.height).data, width: canvas.width, height: canvas.height };
}

function toRendered({ data, width, height }: Pixels): Rendered {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const target = ctx.createImageData(width, height);
  target.data.set(data);
  ctx.putImageData(target, 0, 0);
  return { dataUrl: canvas.toDataURL('image/jpeg', 0.95), width, height };
}

/** Retter opp og renser bildet på enheten. Det sendes ikke noe sted. */
export async function cleanOnDevice(
  src: string,
  corners: Corners,
  settings: CleanSettings | null
): Promise<{ before: Rendered; after: Rendered; settings: CleanSettings }> {
  const pixels = await readPixels(src);
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  try {
    const result = await new Promise<CleanResponse>((resolve, reject) => {
      worker.onmessage = (event: MessageEvent<CleanResponse>) => resolve(event.data);
      worker.onerror = () => reject(new UserError('Rensingen stoppet. Prøv igjen, eller bruk et mindre bilde.'));
      const request: CleanRequest = { pixels, corners, settings };
      worker.postMessage(request, [pixels.data.buffer] as Transferable[]);
    });
    return { before: toRendered(result.straightened), after: toRendered(result.cleaned), settings: result.settings };
  } finally {
    worker.terminate();
  }
}

/** Fjerner én flekk. Plassering og størrelse er andeler av bildebredden og -høyden. */
export async function removeSpot(src: string, x: number, y: number, size: number): Promise<Rendered | null> {
  const pixels = await readPixels(src);
  const done = healSpot(pixels, x * pixels.width, y * pixels.height, (size * pixels.width) / 2);
  return done ? toRendered(pixels) : null;
}

export async function restoreWithAi(
  src: string,
  task: RestoreTask,
  model: { id: ImageModelId; variantId?: string },
  apiKeys: ProviderApiKeys,
  signal?: AbortSignal
): Promise<Rendered & { costOre: number }> {
  const imageDataUrl = await compressReferenceImageForServer(src);
  const seed = Math.floor(Math.random() * 2147483647);
  const response = await fetch('/api/restore', {
    signal,
    method: 'POST',
    headers: await requestHeaders(),
    body: JSON.stringify({
      imageDataUrl,
      task,
      seed,
      imageModel: model.id,
      imageModelVariant: model.variantId,
      falKey: apiKeys.falKey,
      accessPin: apiKeys.accessPin,
    }),
  }).catch(() => null);
  signal?.throwIfAborted();
  const result = (await response?.json().catch(() => null)) as {
    ok: boolean;
    useFreeModels?: boolean;
    imageUrl?: string;
    costOre?: number;
    errorMessage?: string;
  } | null;

  let imageUrl: string;
  let costOre = 0;
  if (result?.ok && result.imageUrl) {
    imageUrl = await inlineRemoteImage(result.imageUrl);
    costOre = result.costOre ?? 0;
  } else if (result?.useFreeModels) {
    const free = await editImageWithFreeModels(
      { masterPrompt: RESTORE_PROMPTS[task], resolvedSeed: seed },
      imageDataUrl,
      apiKeys.hfToken,
      signal
    );
    imageUrl = await inlineRemoteImage(free.imageUrl);
  } else {
    throw new UserError(result?.errorMessage || CONNECTION_ERROR);
  }
  return { ...toRendered(await readPixels(imageUrl)), costOre };
}
