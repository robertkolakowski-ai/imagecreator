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
  otherSrcs: string[],
  corners: Corners,
  settings: CleanSettings | null
): Promise<{ before: Rendered; after: Rendered; settings: CleanSettings; unmatched: number[] }> {
  const pixels = await readPixels(src);
  const others: Pixels[] = [];
  for (const other of otherSrcs) others.push(await readPixels(other));
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  try {
    const result = await new Promise<CleanResponse>((resolve, reject) => {
      worker.onmessage = (event: MessageEvent<CleanResponse>) => resolve(event.data);
      worker.onerror = () => reject(new UserError('Rensingen stoppet. Prøv igjen, eller bruk et mindre bilde.'));
      const request: CleanRequest = { pixels, others, corners, settings };
      worker.postMessage(request, [pixels, ...others].map((p) => p.data.buffer) as Transferable[]);
    });
    return { before: toRendered(result.straightened), after: toRendered(result.cleaned), settings: result.settings, unmatched: result.unmatched };
  } finally {
    worker.terminate();
  }
}

/** Før og etter ved siden av hverandre i ett bilde, til å dele med andre. */
export async function beforeAfterImage(before: Rendered, after: Rendered): Promise<string> {
  const load = async ({ dataUrl }: Rendered) => {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    return img;
  };
  const images = [await load(before), await load(after)];
  // Begge får samme høyde. Brede bilder ligger under hverandre, så de ikke blir små på mobilen.
  const stacked = after.width > after.height;
  const size = Math.min(1600, stacked ? after.width : after.height);
  const boxes = images.map((img) =>
    stacked
      ? { w: size, h: Math.round((size * img.naturalHeight) / img.naturalWidth) }
      : { w: Math.round((size * img.naturalWidth) / img.naturalHeight), h: size }
  );
  const gap = Math.round(size * 0.02);
  const label = Math.round(size * 0.06);
  const canvas = document.createElement('canvas');
  canvas.width = gap * 2 + (stacked ? size : boxes[0].w + gap + boxes[1].w);
  canvas.height = gap + (stacked ? boxes[0].h + boxes[1].h + 2 * label : size + label);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#18181b';
  ctx.font = `600 ${Math.round(label * 0.55)}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let x = gap;
  let y = gap;
  images.forEach((img, i) => {
    const { w, h } = boxes[i];
    ctx.drawImage(img, x, y, w, h);
    ctx.fillText(i === 0 ? 'Før' : 'Etter', x + w / 2, y + h + label / 2);
    if (stacked) y += h + label;
    else x += w + gap;
  });
  return canvas.toDataURL('image/jpeg', 0.92);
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
