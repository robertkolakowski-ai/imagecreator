import React from 'react';
import { Loader2, Wand2 } from 'lucide-react';
import { DarkroomAdjustments, LUT_PRESETS } from '../../types/studio';

interface Props {
  adj: DarkroomAdjustments;
  setAdj: React.Dispatch<React.SetStateAction<DarkroomAdjustments>>;
  autoCalibrating: boolean;
  onAutoCalibrate: () => void;
}

/** AI auto-kalibrering og filmprofil (LUT)-rutenett. */
export const LutGrid: React.FC<Props> = ({ adj, setAdj, autoCalibrating, onAutoCalibrate }) => {
  return (
    <>
      <button
        onClick={onAutoCalibrate}
        disabled={autoCalibrating}
        className="w-full py-2.5 px-3.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/35 text-indigo-100 text-xs font-semibold flex items-center justify-center gap-2 transition"
      >
        {autoCalibrating ? (
          <Loader2 className="w-4 h-4 animate-spin text-indigo-300" />
        ) : (
          <Wand2 className="w-4 h-4 text-indigo-300" />
        )}
        <span>AI Auto-Kalibrer Lys, Farge & Skarphet (0 kr)</span>
      </button>

      <div>
        <div className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
          Filmprofil / Farge-LUT
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {LUT_PRESETS.map((lut) => {
            const active = adj.lutId === lut.id;
            return (
              <button
                key={lut.id}
                onClick={() => setAdj((p) => ({ ...p, lutId: lut.id }))}
                aria-pressed={active}
                className={`p-2 rounded-xl border text-left transition-all ${
                  active
                    ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
                    : 'bg-[#10131D] border-white/[0.06] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <div className="text-xs font-medium truncate">
                  {lut.label}
                </div>
                <div className="text-[11px] text-zinc-400 truncate">
                  {lut.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};
