import { analyzePhoto, cleanPhoto, suggestSettings, type CleanSettings, type Pixels } from './clean';
import { alignPhoto } from './align';
import { layerOver, mergeLayers, type Layer } from './merge';
import { straightFrame, straighten, type Corners } from './straighten';

export interface CleanRequest {
  pixels: Pixels;
  /** Andre bilder av det samme papirbildet. De legges over det første for å fjerne gjenskinn. */
  others: Pixels[];
  corners: Corners;
  /** Null betyr at innstillingene velges ut fra bildet. */
  settings: CleanSettings | null;
}

export interface CleanResponse {
  straightened: Pixels;
  cleaned: Pixels;
  settings: CleanSettings;
  /** Hvilke av de andre bildene som ikke lot seg legge over det første. */
  unmatched: number[];
}

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<CleanRequest>) => void) | null;
  postMessage(message: CleanResponse, transfer: Transferable[]): void;
};

scope.onmessage = ({ data: { pixels, others, corners, settings } }) => {
  const straightened = straighten(pixels, corners);
  const frame = straightFrame(pixels.width, pixels.height, corners);
  const layers: Layer[] = [];
  const unmatched: number[] = [];
  others.forEach((other, index) => {
    const match = alignPhoto(pixels, other);
    if (match) layers.push(layerOver(pixels, other, match, frame.w, frame.h, frame.source));
    else unmatched.push(index);
  });
  const merged = mergeLayers(straightened, layers);
  const analysis = analyzePhoto(merged);
  const used = settings ?? suggestSettings(analysis);
  const cleaned = cleanPhoto(merged, used, analysis);
  scope.postMessage({ straightened, cleaned, settings: used, unmatched }, [
    straightened.data.buffer,
    cleaned.data.buffer,
  ] as Transferable[]);
};
