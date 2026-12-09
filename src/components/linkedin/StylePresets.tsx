import React from 'react';
import { Briefcase, Check } from 'lucide-react';
import { INDUSTRY_PACKS } from './constants';

interface Props {
  selectedPackId: string;
  onSelect: (id: string) => void;
}

/** 3. Bransjestil & antrekk (valgfritt). */
export const StylePresets: React.FC<Props> = ({ selectedPackId, onSelect }) => {
  return (
    <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-2.5">
      <span className="text-xs font-semibold text-white flex items-center gap-1.5">
        <Briefcase className="w-4 h-4 text-indigo-400" />
        3. Bransjestil & Antrekk (valgfritt)
      </span>
      <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
        {INDUSTRY_PACKS.map((p) => {
          const active = p.id === selectedPackId;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelect(p.id)}
              aria-pressed={selectedPackId === p.id}
              className={`w-full p-2.5 rounded-xl text-left border transition ${
                active
                  ? 'bg-indigo-500/20 border-indigo-400 text-white'
                  : 'bg-[#090B11] border-white/[0.06] text-zinc-300 hover:border-white/15'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>{p.label}</span>
                {active && <Check className="w-3.5 h-3.5 text-indigo-300" />}
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                {p.subtitle}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
