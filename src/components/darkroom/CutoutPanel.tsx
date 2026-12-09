import React from 'react';
import { Download, Loader2, Save, Scissors } from 'lucide-react';
import { STUDIO_BACKDROPS } from '../../services/editEngine';
import type { StudioImageItem } from '../../types/studio';
import type { DarkroomActions } from './useDarkroomActions';

interface Props {
  item: StudioImageItem;
  actions: DarkroomActions;
}

/** 1-klikks bakgrunnsfjerner med valg av ny bakgrunn. */
export const CutoutPanel: React.FC<Props> = ({ item, actions }) => {
  const {
    cutoutRunning, cutoutRawPng, cutoutPreviewUrl, backdropId, handleRunCutout, handleSelectBackdrop, handleSaveCutoutToStudio,
  } = actions;
  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-400/30 space-y-1.5">
        <div className="text-xs font-semibold text-white flex items-center gap-1.5">
          <Scissors className="w-4 h-4 text-indigo-400" />
          <span>1-Klikks Bakgrunnsfjerner (BiRefNet AI)</span>
        </div>
        <p className="text-[11px] text-zinc-300 leading-relaxed">
          Klipper ut personer, hårstrå og produkter med krystallklar kant på få sekunder – helt gratis via ZeroGPU eller lynraskt via fal.ai (~2 øre).
        </p>
      </div>

      <button
        onClick={handleRunCutout}
        disabled={cutoutRunning}
        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg"
      >
        {cutoutRunning ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Klipper ut motiv...</span>
          </>
        ) : (
          <>
            <Scissors className="w-4 h-4" />
            <span>
              {cutoutRawPng ? 'Klipp ut på nytt' : 'Fjern bakgrunn med 1 klikk'}
            </span>
          </>
        )}
      </button>

      {cutoutRawPng && (
        <div className="space-y-3 pt-2 border-t border-white/[0.07]">
          <span className="text-xs font-semibold text-zinc-200 block">
            Velg ny bakgrunn:
          </span>
          <div className="grid grid-cols-1 gap-2">
            {STUDIO_BACKDROPS.map((bg) => (
              <button
                key={bg.id}
                onClick={() => handleSelectBackdrop(bg.id)}
                aria-pressed={backdropId === bg.id}
                className={`p-2 rounded-xl border flex items-center gap-3 text-left transition ${
                  backdropId === bg.id
                    ? 'bg-indigo-500/20 border-indigo-400 text-white'
                    : 'bg-[#111420] border-white/10 text-zinc-300'
                }`}
              >
                <span
                  className="w-7 h-7 rounded-lg border border-white/20 shrink-0"
                  style={{ background: bg.previewCss }}
                />
                <span className="text-xs font-medium">{bg.label}</span>
              </button>
            ))}
          </div>

          <div className="space-y-2 pt-2">
            <a
              href={cutoutPreviewUrl || cutoutRawPng}
              download={`utklippet-${item.seed}.png`}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Last ned ferdig PNG</span>
            </a>

            <button
              onClick={handleSaveCutoutToStudio}
              className="w-full py-2 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs text-zinc-200 flex items-center justify-center gap-2"
            >
              <Save className="w-3.5 h-3.5 text-indigo-400" />
              <span>Lagre kopi i Studio-filmrullen</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
