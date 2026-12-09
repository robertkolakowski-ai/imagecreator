import React from 'react';
import { Brush, Eye, RotateCcw, Scissors, Sliders } from 'lucide-react';
import type { DarkroomToolTab } from './constants';

interface Props {
  toolTab: DarkroomToolTab;
  onToolTabChange: (t: DarkroomToolTab) => void;
  onHoldOriginal: (holding: boolean) => void;
  onReset: () => void;
}

/** Verktøyfaner øverst, samt «Hold for Original» og «Nullstill» i fargegraderingsmodus. */
export const DarkroomToolbar: React.FC<Props> = ({ toolTab, onToolTabChange, onHoldOriginal, onReset }) => {
  return (
    <div className="w-full max-w-4xl flex flex-wrap items-center justify-between gap-3 mb-4">
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0D101A] border border-white/10">
        {[
          { id: 'grade' as DarkroomToolTab, label: 'Lys, Farge & 4K', icon: Sliders },
          { id: 'inpaint' as DarkroomToolTab, label: 'Pensel-Redigering', icon: Brush },
          { id: 'cutout' as DarkroomToolTab, label: 'Fjern Bakgrunn', icon: Scissors },
        ].map((tb) => {
          const Icon = tb.icon;
          const active = toolTab === tb.id;
          return (
            <button
              key={tb.id}
              onClick={() => onToolTabChange(tb.id)}
              aria-pressed={active}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                active
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tb.label}</span>
            </button>
          );
        })}
      </div>

      {toolTab === 'grade' && (
        <div className="flex items-center gap-2">
          <button
            onMouseDown={() => onHoldOriginal(true)}
            onMouseUp={() => onHoldOriginal(false)}
            onMouseLeave={() => onHoldOriginal(false)}
            onTouchStart={() => onHoldOriginal(true)}
            onTouchEnd={() => onHoldOriginal(false)}
            className="px-3 py-1.5 rounded-lg bg-[#10131D] border border-white/10 text-xs text-zinc-300 hover:text-white flex items-center gap-1.5 select-none"
          >
            <Eye className="w-3.5 h-3.5 text-indigo-400" />
            <span>Hold for Original</span>
          </button>
          <button
            onClick={onReset}
            className="px-3 py-1.5 rounded-lg bg-[#10131D] border border-white/10 text-xs text-zinc-400 hover:text-white flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Nullstill</span>
          </button>
        </div>
      )}
    </div>
  );
};
