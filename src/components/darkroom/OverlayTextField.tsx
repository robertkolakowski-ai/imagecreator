import React from 'react';
import { Type } from 'lucide-react';
import type { DarkroomAdjustments } from '../../types/studio';

interface Props {
  adj: DarkroomAdjustments;
  setAdj: React.Dispatch<React.SetStateAction<DarkroomAdjustments>>;
}

/** Valgfri plakat-tekst som brennes inn ved eksport. */
export const OverlayTextField: React.FC<Props> = ({ adj, setAdj }) => {
  return (
    <div className="space-y-2 pt-2 border-t border-white/[0.06]">
      <label
        htmlFor="darkroom-overlay-text"
        className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
      >
        <Type className="w-3.5 h-3.5 text-indigo-400" />
        <span>Valgfri Plakat-tekst / Kampanjetittel</span>
      </label>
      <input
        id="darkroom-overlay-text"
        type="text"
        value={adj.overlayText}
        onChange={(e) => setAdj((p) => ({ ...p, overlayText: e.target.value }))}
        placeholder="Skriv tekst som brennes inn ved eksport..."
        className="w-full bg-[#10131D] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 focus:border-indigo-500/60"
      />
    </div>
  );
};
