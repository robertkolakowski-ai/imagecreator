import React from 'react';
import { Download, ImagePlus } from 'lucide-react';
import { BANNER_PRESETS } from './constants';
import { exportExactBanner } from './imageUtils';

interface Props {
  effectiveBannerImage: string | null;
  disabled: boolean;
  onGenerate: (preset: (typeof BANNER_PRESETS)[number]) => void;
}

/** Matchende LinkedIn-toppbanner (1584 x 396). */
export const BannerPanel: React.FC<Props> = ({ effectiveBannerImage, disabled, onGenerate }) => {
  return (
      <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
              <ImagePlus className="w-4 h-4 text-indigo-400" />
              Lag matchende LinkedIn-toppbanner (1584×396 px)
            </span>
            <p className="text-[11px] text-zinc-400">
              Komponert med rolig venstreside slik at profilsirkelen din aldri krasjer med motivet.
            </p>
          </div>
          {effectiveBannerImage && (
            <button
              type="button"
              onClick={() => exportExactBanner(effectiveBannerImage)}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-medium flex items-center gap-1.5 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Last ned 1584×396</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {BANNER_PRESETS.map((bp) => (
            <button
              key={bp.id}
              type="button"
              disabled={disabled}
              onClick={() => onGenerate(bp)}
              className="p-2.5 rounded-xl bg-[#090B11] hover:bg-indigo-500/15 border border-white/[0.07] hover:border-indigo-400/40 text-left transition disabled:opacity-50"
            >
              <span className="text-xs font-medium text-white block">
                {bp.label}
              </span>
              <span className="text-[11px] text-indigo-300 mt-1 block">
                Klikk for å generere banner →
              </span>
            </button>
          ))}
        </div>
      </div>
  );
};
