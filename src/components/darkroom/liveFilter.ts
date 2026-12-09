import { DarkroomAdjustments, LUT_PRESETS } from '../../types/studio';

/** CSS-filter som gir sanntids forhåndsvisning av fargegraderingen. */
export function buildLiveCssFilter(
  adj: DarkroomAdjustments,
  activeLut: (typeof LUT_PRESETS)[number]
): string {
  const brightness = 1 + adj.exposure / 100;
  const contrast = 1 + adj.contrast / 100 + adj.sharpness / 350;
  const saturate = Math.max(0, 1 + adj.saturation / 100);
  const sepia = adj.warmth > 0 ? adj.warmth / 180 : 0;
  const hueRotate = adj.warmth < 0 ? adj.warmth * 0.35 : 0;

  return [
    activeLut.cssFilter !== 'none' ? activeLut.cssFilter : '',
    `brightness(${brightness.toFixed(3)})`,
    `contrast(${contrast.toFixed(3)})`,
    `saturate(${saturate.toFixed(3)})`,
    sepia > 0 ? `sepia(${sepia.toFixed(3)})` : '',
    hueRotate !== 0 ? `hue-rotate(${hueRotate.toFixed(1)}deg)` : '',
  ]
    .filter(Boolean)
    .join(' ');
}
