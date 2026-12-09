import React from 'react';
import { Columns2, Download, Eye, Loader2 } from 'lucide-react';
import { exportSquareAvatar } from './imageUtils';
import type { LinkedInStudioState } from './useLinkedInStudio';

interface Props {
  s: LinkedInStudioState;
  isGenerating: boolean;
  progressMessage?: string;
}

/** LinkedIn-profilkort: banner, sirkelavatar med utsnitt, navn og overskrift. */
export const ProfileCardPreview: React.FC<Props> = ({ s, isGenerating, progressMessage }) => {
  const {
    layoutMode,
    effectiveBannerImage,
    displayAvatarUrl,
    panX,
    panY,
    zoom,
    showEyeGuide,
    setShowEyeGuide,
    setHoldingBefore,
    workingPortraitUrl,
    previewName,
    setPreviewName,
    previewHeadline,
    setPreviewHeadline,
  } = s;
  return (
    <div className="relative rounded-2xl overflow-hidden bg-[#0E111A] border border-white/[0.09] shadow-2xl">
      {isGenerating && layoutMode === 'linkedin_card' && (
        <div className="absolute inset-0 z-30 bg-[#070910]/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
          <Loader2 className="w-7 h-7 text-indigo-400 animate-spin mb-2" />
          <p className="text-sm font-semibold text-white">
            {progressMessage || 'Oppgraderer portrettet ditt...'}
          </p>
        </div>
      )}

      {/* Toppbanner (4:1 forhold, 1584x396) */}
      <div className="relative aspect-[4/1] w-full bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#312E81] overflow-hidden">
        {effectiveBannerImage && (
          <img
            src={effectiveBannerImage}
            alt="LinkedIn Toppbanner"
            className="w-full h-full object-cover"
          />
        )}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          <span className="px-2 py-0.5 rounded bg-black/60 backdrop-blur text-[11px] font-mono text-zinc-300">
            LinkedIn-simulering · 800×800 sirkel
          </span>
        </div>
      </div>

      {/* Profilhode + Sirkelavatar */}
      <div className="px-6 pb-6">
        <div className="relative flex flex-wrap items-end justify-between gap-4 -mt-14 sm:-mt-16 mb-3">
          <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full border-4 border-[#0E111A] bg-[#141826] overflow-hidden shadow-xl">
            <img
              src={displayAvatarUrl}
              alt="LinkedIn Profilbilde"
              style={{
                transform: `translate(${panX}%, ${panY}%) scale(${zoom})`,
                transformOrigin: 'center center',
              }}
              className="w-full h-full object-cover select-none pointer-events-none"
            />
            {showEyeGuide && (
              <div
                style={{ top: '38%' }}
                className="absolute inset-x-0 border-t border-dashed border-emerald-400/75 pointer-events-none"
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onMouseDown={() => setHoldingBefore(true)}
              onMouseUp={() => setHoldingBefore(false)}
              onMouseLeave={() => setHoldingBefore(false)}
              onTouchStart={() => setHoldingBefore(true)}
              onTouchEnd={() => setHoldingBefore(false)}
              className="px-3 py-1.5 rounded-lg bg-[#161A28] hover:bg-white/10 border border-white/10 text-xs text-zinc-200 flex items-center gap-1.5 select-none"
            >
              <Columns2 className="w-3.5 h-3.5 text-amber-300" />
              <span>Hold for Original</span>
            </button>

            <button
              type="button"
              onClick={() => setShowEyeGuide((v) => !v)}
              aria-pressed={showEyeGuide}
              className={`px-2.5 py-1.5 rounded-lg text-xs border flex items-center gap-1.5 ${
                showEyeGuide
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                  : 'bg-[#161A28] border-white/10 text-zinc-400'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Øyelinje</span>
            </button>

            <button
              type="button"
              onClick={() => exportSquareAvatar(workingPortraitUrl, { zoom, panX, panY })}
              className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Last ned Sirkel-utsnitt (800×800)</span>
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <input
            type="text"
            aria-label="Navn i profilforhåndsvisning"
            value={previewName}
            onChange={(e) => setPreviewName(e.target.value)}
            className="bg-transparent text-lg font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 focus:border-b border-indigo-400 w-full max-w-md"
          />
          <input
            type="text"
            aria-label="Overskrift i profilforhåndsvisning"
            value={previewHeadline}
            onChange={(e) => setPreviewHeadline(e.target.value)}
            className="bg-transparent text-xs text-zinc-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 focus:border-b border-indigo-400 w-full"
          />
          <p className="text-[11px] text-zinc-400">
            Norge · 500+ forbindelser · Klikk på navn/tittel over for å teste mot din egen
            profiltekst
          </p>
        </div>
      </div>
    </div>
  );
};
