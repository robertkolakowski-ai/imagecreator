/** Owns the camera stream, including requests that resolve after cancellation. */
export class RoomCameraSession {
  private generation = 0;
  private stream: MediaStream | null = null;

  async start(devices: Pick<MediaDevices, 'getUserMedia'>): Promise<MediaStream | null> {
    this.stop();
    const generation = this.generation;
    const stream = await devices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    if (generation !== this.generation) {
      stream.getTracks().forEach(track => track.stop());
      return null;
    }
    this.stream = stream;
    return stream;
  }

  stop(): void {
    this.generation++;
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = null;
  }
}

export function cameraErrorMessage(error: unknown): string {
  const name = error && typeof error === 'object' && 'name' in error ? String(error.name) : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Kameratilgang ble avslått. Gi tilgang i nettleserinnstillingene, eller last opp et bilde.';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'Fant ikke et tilgjengelig kamera. Last opp et bilde i stedet.';
  if (name === 'NotReadableError') return 'Kameraet er opptatt eller kunne ikke åpnes. Lukk andre apper som bruker det, eller last opp et bilde.';
  return 'Kunne ikke åpne kameraet. Kontroller tilgangen eller last opp et bilde i stedet.';
}

export function scaledRoomPhotoSize(width: number, height: number): { width: number; height: number } {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) throw new Error('Kameraet er ikke klart ennå. Prøv igjen.');
  const scale = Math.min(1, 1152 / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
