/** På mobil er delingsarket veien til Bilder-appen, siden vanlig nedlasting havner i Filer eller ikke virker. */
function prefersShareSheet(): boolean {
  return (
    window.matchMedia('(pointer: coarse)').matches &&
    typeof navigator.canShare === 'function'
  );
}

function download(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** Lagrer et bilde eller en video: delingsark på mobil, vanlig nedlasting ellers. */
export async function saveMedia(url: string, filename: string): Promise<void> {
  if (prefersShareSheet()) {
    try {
      const blob = await (await fetch(url)).blob();
      const files = [new File([blob], filename, { type: blob.type })];
      if (navigator.canShare({ files })) {
        await navigator.share({ files });
        return;
      }
    } catch (error) {
      // Brukeren lukket delingsarket. Andre feil faller tilbake til nedlasting.
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }
  download(url, filename);
}
