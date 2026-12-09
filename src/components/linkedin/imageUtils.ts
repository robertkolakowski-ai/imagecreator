export async function compressFileToDataUrl(file: File, maxDim = 1088): Promise<string> {
  const raw = await new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result || ''));
    r.onerror = rej;
    r.readAsDataURL(file);
  });
  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, maxDim / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(64, Math.round((img.width * s) / 16) * 16);
      c.height = Math.max(64, Math.round((img.height * s) / 16) * 16);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', 0.92));
    };
    img.onerror = () => resolve(raw);
    img.src = raw;
  });
}

function triggerDownload(href: string, filename: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function loadForCanvas(src: string, onLoad: (img: HTMLImageElement) => void) {
  const img = new Image();
  if (!src.startsWith('data:') && !src.startsWith('/')) {
    img.crossOrigin = 'anonymous';
  }
  img.onload = () => onLoad(img);
  img.src = src;
}

export function downloadFullPortrait(url: string) {
  triggerDownload(url, `linkedin-portrett-full-${Date.now()}.jpg`);
}

export function exportSquareAvatar(
  url: string,
  crop: { zoom: number; panX: number; panY: number }
) {
  loadForCanvas(url, (img) => {
    const size = 800;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#11141F';
    ctx.fillRect(0, 0, size, size);

    const coverScale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
    const drawW = img.naturalWidth * coverScale * crop.zoom;
    const drawH = img.naturalHeight * coverScale * crop.zoom;
    const dx = (size - drawW) / 2 + (crop.panX / 100) * size;
    const dy = (size - drawH) / 2 + (crop.panY / 100) * size;

    ctx.drawImage(img, dx, dy, drawW, drawH);
    triggerDownload(c.toDataURL('image/png'), 'linkedin-profilbilde-800x800.png');
  });
}

export function exportExactBanner(srcUrl: string) {
  loadForCanvas(srcUrl, (img) => {
    const targetW = 1584;
    const targetH = 396;
    const c = document.createElement('canvas');
    c.width = targetW;
    c.height = targetH;
    const ctx = c.getContext('2d')!;
    const s = Math.max(targetW / img.naturalWidth, targetH / img.naturalHeight);
    const dw = img.naturalWidth * s;
    const dh = img.naturalHeight * s;
    ctx.drawImage(img, (targetW - dw) / 2, (targetH - dh) / 2, dw, dh);
    triggerDownload(c.toDataURL('image/png'), 'linkedin-toppbanner-1584x396.png');
  });
}
