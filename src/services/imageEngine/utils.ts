export const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function loadImgElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Kunne ikke lese bilde'));
    img.src = src;
  });
}
