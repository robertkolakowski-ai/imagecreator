import React from 'react';
import { Camera } from 'lucide-react';
import { Slider } from '../ui';
import type { LinkedInStudioState } from './useLinkedInStudio';

interface Props {
  s: LinkedInStudioState;
}

/** Sirkel-utsnitt: zoom og X/Y-forskyvning. */
export const CropControls: React.FC<Props> = ({ s }) => {
  const { zoom, setZoom, panX, setPanX, panY, setPanY, resetCrop } = s;
  return (
    <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-white flex items-center gap-1.5">
          <Camera className="w-4 h-4 text-indigo-400" aria-hidden="true" />
          Finjuster utsnitt i LinkedIn-sirkelen
        </span>
        <button
          type="button"
          onClick={resetCrop}
          className="text-[11px] text-zinc-400 hover:text-white"
        >
          Nullstill utsnitt
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Slider
          label="Zoom (Nærhet)"
          min={1}
          max={2.2}
          step={0.02}
          value={zoom}
          onValueChange={setZoom}
          formatValue={(n) => `${n.toFixed(2)}x`}
        />
        <Slider
          label="Sideveis (X)"
          min={-35}
          max={35}
          step={1}
          value={panX}
          onValueChange={setPanX}
          formatValue={(n) => `${n}%`}
        />
        <Slider
          label="Høyde (Y)"
          min={-35}
          max={35}
          step={1}
          value={panY}
          onValueChange={setPanY}
          formatValue={(n) => `${n}%`}
        />
      </div>
    </div>
  );
};
