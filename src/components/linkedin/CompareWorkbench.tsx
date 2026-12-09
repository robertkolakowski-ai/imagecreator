import React from 'react';
import { Download, Layers, Loader2, Maximize2 } from 'lucide-react';
import { RetouchSliders } from './RetouchSliders';
import { downloadFullPortrait } from './imageUtils';
import type { LinkedInStudioState } from './useLinkedInStudio';

interface Props {
  s: LinkedInStudioState;
  isGenerating: boolean;
  progressMessage?: string;
}

/** Side-ved-side arbeidsbenk: original ↔ arbeidsbilde, utkastvelger og retusjspaker. */
export const CompareWorkbench: React.FC<Props> = ({ s, isGenerating, progressMessage }) => {
  const {
    layoutMode,
    fileRef,
    uploadedSelfie,
    originalReferenceUrl,
    workingPortraitUrl,
    generatedHeadshot,
    activeHistoryIdx,
    setActiveHistoryIdx,
    headshotHistory,
    setFullPreviewOpen,
    retouch: { hasLiveSliderAdjustment },
  } = s;
  return (
    <div className="rounded-2xl bg-[#0D101A] border border-white/[0.09] p-4 space-y-4 shadow-2xl">
      {/* Mobil: forhåndsvisningen er klistret øverst så spakene under viser effekten uten scrolling */}
      <div className="max-md:sticky max-md:top-14 max-md:z-20 max-md:-mx-4 max-md:-mt-4 max-md:px-4 max-md:pt-3 max-md:pb-2 max-md:bg-[#0D101A]/95 max-md:backdrop-blur max-md:border-b max-md:border-white/[0.08]">
        <div className="grid grid-cols-2 gap-2 md:gap-4">
          {/* VENSTRE KORT: ORIGINAL (Låst referanse – endres ALDRI) */}
          <div className="rounded-xl bg-[#080A11] border border-white/[0.08] overflow-hidden flex flex-col">
            <div className="px-3.5 py-2.5 border-b border-white/[0.07] flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-zinc-400" />
                Original (Urørt referanse)
              </span>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="text-[11px] text-indigo-300 hover:text-white"
              >
                {uploadedSelfie ? 'Bytt original' : 'Last opp foto'}
              </button>
            </div>
            <div
              className={`relative w-full bg-[#06080E] flex items-center justify-center p-2 ${
                layoutMode === 'side_by_side' ? 'h-[26vh] md:h-[470px]' : 'h-[26vh] md:h-[350px]'
              }`}
            >
              <img
                src={originalReferenceUrl}
                alt="Originalbilde"
                className="max-h-full max-w-full object-contain rounded-lg"
              />
            </div>
          </div>

          {/* HØYRE KORT: DITT ARBEIDSBILDE (Oppdateres live med AI & retusjspaker!) */}
          <div className="rounded-xl bg-[#080A11] border border-indigo-400/35 overflow-hidden flex flex-col">
            <div className="px-3.5 py-2.5 border-b border-white/[0.07] flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-white flex items-center gap-1.5 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                {generatedHeadshot
                  ? `Arbeidsbilde · Utkast #${activeHistoryIdx + 1}`
                  : hasLiveSliderAdjustment
                    ? 'Arbeidsbilde (Sanntids retusj)'
                    : 'Arbeidsbilde (Klar for endring)'}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setFullPreviewOpen(true)}
                  aria-label="Forstørr sammenligning"
                  className="p-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 hover:text-white"
                  title="Forstørr sammenligning"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => downloadFullPortrait(workingPortraitUrl)}
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold flex items-center gap-1"
                  title="Last ned portrettet i full oppløsning"
                >
                  <Download className="w-3 h-3" />
                  <span>Last ned</span>
                </button>
              </div>
            </div>

            <div
              className={`relative w-full bg-[#06080E] flex items-center justify-center p-2 ${
                layoutMode === 'side_by_side' ? 'h-[26vh] md:h-[470px]' : 'h-[26vh] md:h-[350px]'
              }`}
            >
              {isGenerating && (
                <div className="absolute inset-0 z-20 bg-[#070910]/80 backdrop-blur-sm flex flex-col items-center justify-center p-5 text-center">
                  <Loader2 className="w-7 h-7 text-indigo-400 animate-spin mb-2.5" />
                  <p className="text-xs font-semibold text-white">
                    {progressMessage || 'Jobber med portrettet ditt...'}
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Originalbildet til venstre forblir helt urørt så du enkelt kan sammenligne!
                  </p>
                </div>
              )}
              <img
                src={workingPortraitUrl}
                alt="Aktivt arbeidsbilde"
                className="max-h-full max-w-full object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Versjons-velger hvis brukeren har generert ett eller flere utkast */}
      {headshotHistory.length > 0 && (
        <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-zinc-400 flex items-center gap-1 mr-1">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              Dine utkast:
            </span>
            <button
              type="button"
              onClick={() => setActiveHistoryIdx(-1)}
              className={`px-2.5 py-1 rounded-lg text-[11px] border transition ${
                activeHistoryIdx === -1
                  ? 'bg-zinc-700 border-zinc-400 text-white'
                  : 'bg-[#080A11] border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              Kun Original + Spaker
            </button>
            {headshotHistory.map((h, idx) => (
              <button
                key={h.id}
                type="button"
                onClick={() => setActiveHistoryIdx(idx)}
                className={`px-2.5 py-1 rounded-lg text-[11px] border transition ${
                  activeHistoryIdx === idx
                    ? 'bg-indigo-600 border-indigo-400 text-white font-semibold'
                    : 'bg-[#080A11] border-white/10 text-zinc-300 hover:text-white'
                }`}
              >
                Utkast #{idx + 1}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-zinc-400">
            Klikk mellom utkastene dine – originalen til venstre blir alltid stående!
          </span>
        </div>
      )}

      <RetouchSliders retouch={s.retouch} />
    </div>
  );
};
