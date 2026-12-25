import { analyzePhoto, cleanPhoto, suggestSettings, type CleanSettings, type Pixels } from './clean';
import { straighten, type Corners } from './straighten';

export interface CleanRequest {
  pixels: Pixels;
  corners: Corners;
  /** Null betyr at innstillingene velges ut fra bildet. */
  settings: CleanSettings | null;
}

export interface CleanResponse {
  straightened: Pixels;
  cleaned: Pixels;
  settings: CleanSettings;
}

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<CleanRequest>) => void) | null;
  postMessage(message: CleanResponse, transfer: Transferable[]): void;
};

scope.onmessage = ({ data: { pixels, corners, settings } }) => {
  const straightened = straighten(pixels, corners);
  const analysis = analyzePhoto(straightened);
  const used = settings ?? suggestSettings(analysis);
  const cleaned = cleanPhoto(straightened, used, analysis);
  scope.postMessage({ straightened, cleaned, settings: used }, [
    straightened.data.buffer,
    cleaned.data.buffer,
  ] as Transferable[]);
};
