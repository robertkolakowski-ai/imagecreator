import { withEarlierChange } from '@agents/studio-graph/earlierChanges';
import type { StudioGenerationRequest } from '@agents/types';
import type { ProviderApiKeys, StudioImageItem } from '../types/studio';
import { requestHeaders } from './accountKeys';

export interface ResultCheck {
  itemId: string;
  /** Bestillingen, så «Prøv igjen» kan gjenta den. */
  request: StudioGenerationRequest;
  status: 'checking' | 'match' | 'problem';
  problemNo?: string;
  fixNo?: string;
}

const SETTING_KEY = 'imagecreator_result_check';

export function isResultCheckOn(): boolean {
  try {
    return localStorage.getItem(SETTING_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setResultCheckOn(on: boolean): void {
  try {
    localStorage.setItem(SETTING_KEY, on ? 'on' : 'off');
  } catch {
    // Valget gjelder da bare til siden lastes på nytt.
  }
}

/** Sjekken trenger bare å se hva bildet viser. Et lite bilde går fortere og koster mindre. */
async function shrink(src: string): Promise<string> {
  const img = new Image();
  if (!src.startsWith('data:') && !src.startsWith('/')) img.crossOrigin = 'anonymous';
  img.src = src;
  await img.decode();
  const scale = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85);
}

export async function checkImage(
  item: StudioImageItem,
  request: StudioGenerationRequest,
  apiKeys: ProviderApiKeys
): Promise<{ ok: boolean; problemNo?: string; fixNo?: string; costOre?: number }> {
  try {
    const [imageDataUrl, originalDataUrl] = await Promise.all([
      shrink(item.imageUrl),
      request.referenceImageDataUrl ? shrink(request.referenceImageDataUrl) : undefined,
    ]);
    const res = await fetch('/api/check', {
      method: 'POST',
      headers: await requestHeaders(),
      body: JSON.stringify({ prompt: withEarlierChange(request.prompt, request.previousInstructions), imageDataUrl, originalDataUrl, falKey: apiKeys.falKey, accessPin: apiKeys.accessPin }),
    });
    return res.ok ? await res.json() : { ok: false };
  } catch (error) {
    // Bildet er ferdig og lagret. Da skal ikke en feil i sjekken vises som en feil.
    console.error('Sjekk av bildet:', error);
    return { ok: false };
  }
}
