import React from 'react';
import { Loader2, Sparkles, Wand2 } from 'lucide-react';
import { MICRO_RETOUCHES } from './constants';
import type { LinkedInStudioState } from './useLinkedInStudio';

interface Props {
  s: LinkedInStudioState;
  isGenerating: boolean;
  progressMessage?: string;
}

/** 2. Brukerens beskjed, hurtigvalg-chips og generer-knapp. */
export const InstructionPanel: React.FC<Props> = ({ s, isGenerating, progressMessage }) => {
  const {
    headshotHistory, uploadedSelfie, setEditSourceMode, editSourceMode, extraNote, setExtraNote,
    activeMicroIds, toggleMicro, liveIntentPreview, runHeadshotGeneration,
  } = s;
  return (
    <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-white flex items-center gap-1.5">
          <Wand2 className="w-4 h-4 text-indigo-400" />
          2. Din beskjed til bildet (1. prioritet)
        </span>
        {headshotHistory.length > 0 && uploadedSelfie && (
          <button
            type="button"
            onClick={() =>
              setEditSourceMode((m) =>
                m === 'original' ? 'current' : 'original'
              )
            }
            className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-400/30 text-indigo-200"
            title="Velg om neste AI-generering skal starte fra Originalen eller bygge videre på aktivt utkast"
          >
            Kilde: {editSourceMode === 'current' ? 'Aktivt utkast' : 'Original'}
          </button>
        )}
      </div>

      <textarea
        rows={2}
        aria-label="Din instruks til portrettet"
        value={extraNote}
        onChange={(e) => setExtraNote(e.target.value)}
        placeholder="Skriv på vanlig norsk – f.eks. «gjør bildet optimalt for linkedin», «kan du fjerne en større del av rynkene», «uten slips»..."
        className="w-full bg-[#090B11] border border-white/[0.08] focus:border-indigo-400/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-400 resize-none"
      />

      <div className="flex flex-wrap gap-1.5">
        {MICRO_RETOUCHES.map((m) => {
          const active = Boolean(activeMicroIds[m.id]);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => toggleMicro(m.id)}
              aria-pressed={active}
              className={`text-[11px] px-2.5 py-1 rounded-lg border transition flex items-center gap-1 ${
                active
                  ? 'bg-indigo-500/25 border-indigo-400 text-white'
                  : 'bg-[#090B11] border-white/[0.07] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span>{active ? '✓' : '+'}</span>
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sanntids bekreftelse som viser NØYAKTIG hvordan appen forstår beskjeden din! */}
      {(extraNote.trim().length > 0 ||
        Object.values(activeMicroIds).some(Boolean)) && (
        <div className="rounded-xl bg-indigo-500/[0.08] border border-indigo-400/25 px-3 py-2 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-indigo-200">
              Slik tolker AI beskjeden din:
            </span>
            {(liveIntentPreview.retouchDirectives.keepOriginalClothes ||
              liveIntentPreview.retouchDirectives.customClothesNo) && (
              <span className="text-[11px] text-emerald-300 font-mono">
                Beholder/bruker dine klær
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {liveIntentPreview.detectedActionsNo.map((act) => (
              <span
                key={act}
                className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-200"
              >
                ✓ {act}
              </span>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => runHeadshotGeneration()}
        disabled={isGenerating}
        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 transition"
      >
        {isGenerating ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{progressMessage || 'Oppgraderer portrettet ditt...'}</span>
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" />
            <span>
              {uploadedSelfie
                ? headshotHistory.length > 0
                  ? `Lag nytt utkast (#${headshotHistory.length + 1}) med denne beskjeden`
                  : 'Utfør på mitt bilde'
                : 'Generer LinkedIn-portrett'}
            </span>
          </>
        )}
      </button>
    </div>
  );
};
