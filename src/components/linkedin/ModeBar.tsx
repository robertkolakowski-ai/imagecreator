import React from 'react';
import { Columns2, KeyRound, LayoutGrid, UserCheck } from 'lucide-react';
import type { WorkspaceLayoutMode } from './constants';

interface Props {
  layoutMode: WorkspaceLayoutMode;
  onLayoutModeChange: (m: WorkspaceLayoutMode) => void;
  hasPaidKey: boolean;
  hasAnyUserKey: boolean;
  onOpenKeyGuide: () => void;
}

/** Toppbar: arbeidsmodus-velger + nøkkel-guide. */
export const ModeBar: React.FC<Props> = ({ layoutMode, onLayoutModeChange, hasPaidKey, hasAnyUserKey, onOpenKeyGuide }) => {
  return (
    <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-3.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-semibold text-zinc-300 mr-1.5">
          Arbeidsmodus:
        </span>
        {(
          [
            {
              id: 'both',
              label: 'Side-ved-Side + Profilkort',
              icon: LayoutGrid,
            },
            {
              id: 'side_by_side',
              label: 'Kun Stor Side-ved-Side (Original ↔ Nytt)',
              icon: Columns2,
            },
            {
              id: 'linkedin_card',
              label: 'Kun LinkedIn-Profilkort',
              icon: UserCheck,
            },
          ] as Array<{
            id: WorkspaceLayoutMode;
            label: string;
            icon: React.FC<{ className?: string }>;
          }>
        ).map((m) => {
          const Icon = m.icon;
          const active = layoutMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onLayoutModeChange(m.id)}
              aria-pressed={layoutMode === m.id}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition ${
                active
                  ? 'bg-indigo-600 border-indigo-400 text-white shadow'
                  : 'bg-[#080A11] border-white/[0.08] text-zinc-300 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onOpenKeyGuide()}
        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
          hasAnyUserKey
            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25'
            : 'bg-amber-500/15 border-amber-400/40 text-amber-200 hover:bg-amber-500/25'
        }`}
      >
        <KeyRound className="w-3.5 h-3.5" />
        <span>
          {hasPaidKey
            ? '✓ Pro-nøkkel aktiv (Nøkkel-guide)'
            : hasAnyUserKey
              ? '✓ HF-Token aktiv (Nøkkel-guide)'
              : 'Slik lager og legger du inn nøkler →'}
        </span>
      </button>
    </div>
  );
};
