import { StudioImageItem } from '../types/studio';

export type ExportFormat = 'image/png' | 'image/jpeg' | 'image/webp';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function fetchImageDataUrl(url: string): Promise<string> {
  if (url.startsWith('data:')) return url;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Kunne ikke hente bilde');
  const blob = await res.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function convertToFormat(
  dataUrl: string,
  format: ExportFormat,
  quality = 0.95
): Promise<string> {
  if (format === 'image/png') return dataUrl;
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = dataUrl;
  });
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d')!;
  if (format === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0);
  return canvas.toDataURL(format, quality);
}

export function safeFileName(item: StudioImageItem): string {
  const base = (item.title || item.genre || 'bilde')
    .toLowerCase()
    .replace(/[^a-z0-9æøå]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${base || 'bilde'}-${item.seed}`;
}

/**
 * Leveringspakke: laster ned bildet i valgt format PLUS en sidekar .json med
 * full prompt-/metadata. Gjør resultatet klart for kundelevering.
 */
export async function exportDeliveryPackage(
  item: StudioImageItem,
  format: ExportFormat = 'image/png'
): Promise<void> {
  const dataUrl = await fetchImageDataUrl(item.imageUrl);
  const outUrl = await convertToFormat(dataUrl, format);
  const blob = await (await fetch(outUrl)).blob();
  triggerDownload(blob, `${safeFileName(item)}.${format.split('/')[1]}`);

  const meta = {
    title: item.title,
    promptNo: item.promptNo,
    masterPrompt: item.masterPrompt,
    negativePrompt: item.negativePrompt,
    genre: item.genre,
    qualityTier: item.qualityTier,
    aspectRatio: item.aspectRatio,
    lens: item.lens,
    lighting: item.lighting,
    seed: item.seed,
    modelLabel: item.modelLabel,
    width: item.width,
    height: item.height,
    createdAt: item.createdAt,
  };
  triggerDownload(
    new Blob([JSON.stringify(meta, null, 2)], { type: 'application/json' }),
    `${safeFileName(item)}.json`
  );
}

/**
 * Bygger og laster ned et kontaktkort (contact sheet) av valgte bilder – perfekt
 * for å presentere en bildeserie/prosjekt til kunde.
 */
export async function exportContactSheet(
  items: StudioImageItem[],
  title = 'ImageCreator Kontaktkort'
): Promise<void> {
  const cols = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(items.length))));
  const cell = 360;
  const pad = 24;
  const headerH = 70;
  const rows = Math.ceil(items.length / cols);
  const canvas = document.createElement('canvas');
  canvas.width = cols * cell + pad * 2;
  canvas.height = headerH + rows * (cell + pad) + pad;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0B0D14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#E5E7EB';
  ctx.font = '600 28px Inter, sans-serif';
  ctx.fillText(title, pad, 46);
  ctx.fillStyle = '#818CF8';
  ctx.font = '500 16px Inter, sans-serif';
  ctx.fillText(
    `${items.length} bilder · ImageCreator Pro Studio`,
    pad,
    headerH - 8
  );

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const x = pad + (i % cols) * cell;
    const y = headerH + Math.floor(i / cols) * (cell + pad);
    try {
      const du = await fetchImageDataUrl(it.imageUrl);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = reject;
        im.src = du;
      });
      ctx.drawImage(img, x, y, cell, cell);
    } catch {
      ctx.fillStyle = '#1F2430';
      ctx.fillRect(x, y, cell, cell);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.strokeRect(x, y, cell, cell);
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.font = '500 13px Inter, sans-serif';
    ctx.fillText(
      `#${it.seed}`,
      x + 8,
      y + cell - 12
    );
  }

  const blob = await new Promise<Blob>((resolve) =>
    canvas.toBlob((b) => resolve(b!), 'image/png')
  );
  triggerDownload(blob, `kontaktkort-${Date.now()}.png`);
}
