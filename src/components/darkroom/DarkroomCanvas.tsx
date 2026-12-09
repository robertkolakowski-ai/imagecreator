import React from 'react';
import { Loader2 } from 'lucide-react';
import type { DarkroomAdjustments, StudioImageItem } from '../../types/studio';
import type { DarkroomToolTab } from './constants';
import type { BrushMask } from './useBrushMask';

interface Props {
  item: StudioImageItem;
  toolTab: DarkroomToolTab;
  adj: DarkroomAdjustments;
  activeLut: { tintOverlay: string };
  liveCssFilter: string;
  holdingOriginal: boolean;
  mask: BrushMask;
  cutoutPreviewUrl: string | null;
  backdropId: string;
  inpaintRunning: boolean;
  inpaintStatus: string;
  cutoutRunning: boolean;
}

/** Hovedramme: bilde med sanntids filter, pensellerret, vignett og tekst-overlegg. */
export const DarkroomCanvas: React.FC<Props> = ({
  item, toolTab, adj, activeLut, liveCssFilter, holdingOriginal, mask, cutoutPreviewUrl, backdropId,
  inpaintRunning, inpaintStatus, cutoutRunning,
}) => {
  const { imgRef, maskCanvasRef, syncMaskCanvasSize, canvasHandlers } = mask;
  return (
    <div
      className="relative rounded-2xl overflow-hidden border border-white/10 shadow-[0_28px_70px_-15px_rgba(0,0,0,0.9)] max-w-4xl select-none"
      style={{
        background:
          toolTab === 'cutout' && cutoutPreviewUrl && backdropId === 'transparent'
            ? 'repeating-conic-gradient(#1f2433 0% 25%, #10131d 0% 50%) 50% / 20px 20px'
            : '#07080C',
      }}
    >
      <img
        ref={imgRef}
        onLoad={syncMaskCanvasSize}
        src={
          toolTab === 'cutout' && cutoutPreviewUrl
            ? cutoutPreviewUrl
            : item.imageUrl
        }
        alt={item.isShowcasePreset ? `Eksempelbilde: ${item.title}` : item.title}
        style={{ filter: liveCssFilter }}
        className="max-h-[34vh] lg:max-h-[64vh] w-auto object-contain block transition-all duration-75"
        draggable={false}
      />

      {/* Interaktivt Pensel-lerret oppå bildet i Inpaint-modus */}
      {toolTab === 'inpaint' && (
        <canvas
          ref={maskCanvasRef}
          {...canvasHandlers}
          className="absolute inset-0 w-full h-full cursor-crosshair touch-none"
        />
      )}

      {/* Lasteskjerm ved AI Inpaint eller Bakgrunnsfjerning */}
      {(inpaintRunning || cutoutRunning) && (
        <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
          <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mb-3" />
          <p className="text-sm font-medium text-white">
            {inpaintRunning
              ? inpaintStatus || 'Redigerer det malte området...'
              : 'Klipper ut motiv og hårstrå med BiRefNet AI...'}
          </p>
        </div>
      )}

      {toolTab === 'grade' &&
        !holdingOriginal &&
        activeLut.tintOverlay !== 'transparent' && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ backgroundColor: activeLut.tintOverlay }}
          />
        )}

      {toolTab === 'grade' && !holdingOriginal && adj.vignette > 0 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle, rgba(0,0,0,0) 35%, rgba(0,0,0,${(
              adj.vignette / 115
            ).toFixed(2)}) 100%)`,
          }}
        />
      )}

      {toolTab === 'grade' && !holdingOriginal && adj.overlayText.trim() && (
        <div
          className={`absolute inset-0 p-6 pointer-events-none flex ${
            adj.overlayPosition === 'center'
              ? 'items-center justify-center text-center'
              : adj.overlayPosition === 'bottom-center'
                ? 'items-end justify-center text-center'
                : 'items-end justify-start text-left'
          }`}
        >
          <span className="text-white font-bold text-xl lg:text-2xl tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]">
            {adj.overlayText}
          </span>
        </div>
      )}
    </div>
  );
};
