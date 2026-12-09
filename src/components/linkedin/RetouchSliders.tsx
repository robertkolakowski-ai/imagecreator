import React from 'react';
import { RotateCcw, Wand2 } from 'lucide-react';
import { Slider } from '../ui';
import type { RetouchSlidersState } from './useRetouchSliders';

interface Props {
  retouch: RetouchSlidersState;
}

/** Fire sanntids studio-spaker for hud og blikk, rett under sammenligningsbildene. */
export const RetouchSliders: React.FC<Props> = ({ retouch }) => {
  const {
    skinRetouchPct,
    setSkinRetouchPct,
    underEyePct,
    setUnderEyePct,
    skinGlowWarmth,
    setSkinGlowWarmth,
    eyeClarityPct,
    setEyeClarityPct,
    hasLiveSliderAdjustment,
    reset,
    setAll,
  } = retouch;
  const pct = (n: number) => `${n}%`;

  return (
    <div className="p-3.5 rounded-xl bg-indigo-500/[0.06] border border-indigo-400/20 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-white flex items-center gap-1.5">
          <Wand2 className="w-3.5 h-3.5 text-indigo-300" aria-hidden="true" />
          Sanntids Finjustering av Hud & Blikk (ser effekten direkte mot originalen!)
        </span>
        <div className="flex items-center gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => setAll(58, 50, 18, 50)}
            className="text-emerald-300 hover:underline"
          >
            Naturlig LinkedIn-glød
          </button>
          <span className="text-zinc-400" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            onClick={() => setAll(85, 75, 16, 60)}
            className="text-indigo-300 hover:underline"
          >
            Sterk rynkedemping
          </button>
          {hasLiveSliderAdjustment && (
            <>
              <span className="text-zinc-400" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={reset}
                className="text-zinc-400 hover:text-white flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Nullstill</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Slider
          label="Rynkedemping"
          min={0}
          max={100}
          step={2}
          value={skinRetouchPct}
          onValueChange={setSkinRetouchPct}
          formatValue={pct}
        />
        <Slider
          label="Lysne under øyne"
          min={0}
          max={100}
          step={2}
          value={underEyePct}
          onValueChange={setUnderEyePct}
          formatValue={pct}
        />
        <Slider
          label="Hudglød / Rødhet"
          min={-35}
          max={45}
          step={2}
          value={skinGlowWarmth}
          onValueChange={setSkinGlowWarmth}
          formatValue={(n) => (n > 0 ? `+${n}` : String(n))}
        />
        <Slider
          label="Øyeskarphet"
          min={0}
          max={100}
          step={2}
          value={eyeClarityPct}
          onValueChange={setEyeClarityPct}
          formatValue={pct}
        />
      </div>
    </div>
  );
};
