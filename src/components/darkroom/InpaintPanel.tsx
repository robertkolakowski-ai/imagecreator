import React from 'react';
import { Brush, Eraser, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { Slider } from '../ui';
import { INPAINT_SUGGESTIONS } from './constants';
import type { DarkroomActions } from './useDarkroomActions';
import type { BrushMask } from './useBrushMask';

interface Props {
  mask: BrushMask;
  actions: DarkroomActions;
}

/** Pensel-redigering (Inpainting): penselstørrelse, viskelær, instruks og kjør. */
export const InpaintPanel: React.FC<Props> = ({ mask, actions }) => {
  const { brushSize, setBrushSize, eraserMode, setEraserMode, clearMaskCanvas, hasMaskStrokes } =
    mask;
  const { inpaintPromptNo, setInpaintPromptNo, inpaintRunning, handleRunBrushInpaint } = actions;
  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-400/30 space-y-1.5">
        <div className="text-xs font-semibold text-white flex items-center gap-1.5">
          <Brush className="w-4 h-4 text-indigo-400" />
          <span>Smart Pensel-Redigering (Inpainting)</span>
        </div>
        <p className="text-[11px] text-zinc-300 leading-relaxed">
          1. Mal med lilla pensel direkte over området i bildet du vil endre.
          <br />
          2. Beskriv endringen på norsk under. Kun det malte området byttes ut – resten av bildet
          låses 100 %!
        </p>
      </div>

      {/* Penselstørrelse & Viskelær */}
      <div className="space-y-2.5">
        <Slider
          label="Penselstørrelse"
          min={14}
          max={120}
          value={brushSize}
          onValueChange={setBrushSize}
          formatValue={(n) => `${n} px`}
        />

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={() => setEraserMode((v) => !v)}
            aria-pressed={eraserMode}
            className={`py-2 px-3 rounded-xl text-xs border flex items-center justify-center gap-1.5 transition ${
              eraserMode
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-[#111420] border-white/10 text-zinc-300'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>{eraserMode ? 'Viskelær PÅ' : 'Viskelær'}</span>
          </button>
          <button
            onClick={clearMaskCanvas}
            className="py-2 px-3 rounded-xl bg-[#111420] hover:bg-white/10 border border-white/10 text-xs text-zinc-300 flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Tøm pensel</span>
          </button>
        </div>
      </div>

      {/* Hva skal endres */}
      <div className="space-y-2 pt-2 border-t border-white/[0.06]">
        <label
          htmlFor="darkroom-inpaint-prompt"
          className="block text-xs font-semibold text-zinc-200"
        >
          Hva vil du endre i det malte feltet?
        </label>
        <textarea
          id="darkroom-inpaint-prompt"
          rows={3}
          value={inpaintPromptNo}
          onChange={(e) => setInpaintPromptNo(e.target.value)}
          placeholder="F.eks. «Fjern dette objektet naturlig» eller «Bytt skjorten til en mørk dressjakke»..."
          className="w-full bg-[#111420] border border-white/10 rounded-xl p-2.5 text-xs text-zinc-100 placeholder:text-zinc-400 resize-none"
        />

        <div className="space-y-1">
          <span className="text-[11px] text-zinc-400 block">Hurtigvalg:</span>
          <div className="flex flex-wrap gap-1.5">
            {INPAINT_SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => setInpaintPromptNo(s)}
                className="text-[11px] px-2 py-1 rounded-lg bg-[#111420] hover:bg-indigo-500/20 border border-white/[0.07] text-zinc-300 text-left"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        onClick={handleRunBrushInpaint}
        disabled={inpaintRunning || !hasMaskStrokes}
        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 disabled:opacity-45 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg"
      >
        {inpaintRunning ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Utfører pensel-redigering...</span>
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" />
            <span>Utfør Pensel-Endring nå</span>
          </>
        )}
      </button>
    </div>
  );
};
