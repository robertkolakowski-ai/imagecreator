import React from 'react';
import { Sparkles, Upload, UserCheck } from 'lucide-react';
import type { LinkedInStudioState } from './useLinkedInStudio';

interface Props {
  s: LinkedInStudioState;
  isGenerating: boolean;
}

/** 1. Kildebilde + 1-klikks optimalisering. */
export const SourcePanel: React.FC<Props> = ({ s, isGenerating }) => {
  const {
    fileRef,
    uploadedSelfie,
    handleUploadSelfie,
    removeSelfie,
    handleOneClickOptimalLinkedIn,
  } = s;
  return (
    <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-white flex items-center gap-1.5">
          <UserCheck className="w-4 h-4 text-indigo-400" />
          1. Ditt Originalbilde (Alltid synlig til venstre)
        </span>
        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
          Låser identitet
        </span>
      </div>

      <input
        ref={fileRef}
        type="file"
        aria-label="Last opp portrettfoto"
        accept="image/*"
        onChange={handleUploadSelfie}
        className="hidden"
      />

      {uploadedSelfie ? (
        <div className="space-y-2.5">
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-400/35">
            <img
              src={uploadedSelfie}
              alt="Din opplastede selfie"
              className="w-14 h-14 rounded-xl object-cover border border-white/15 shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-semibold text-white">
                Originalfoto er låst som referanse!
              </p>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="text-indigo-300 hover:text-white underline"
                >
                  Bytt foto
                </button>
                <span className="text-zinc-400">·</span>
                <button
                  type="button"
                  onClick={removeSelfie}
                  className="text-zinc-400 hover:text-white"
                >
                  Fjern
                </button>
              </div>
            </div>
          </div>

          {/* 1-klikks hurtigknapp inspirert av «gjør bildet optimalt for linkedin» */}
          <button
            type="button"
            disabled={isGenerating}
            onClick={handleOneClickOptimalLinkedIn}
            className="w-full py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition"
          >
            <Sparkles className="w-4 h-4" />
            <span>✨ 1-Klikk: «Gjør bildet optimalt for LinkedIn»</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-full p-4 rounded-xl border border-dashed border-indigo-400/45 bg-indigo-500/10 hover:bg-indigo-500/15 text-left flex items-center gap-3 transition"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center shrink-0">
            <Upload className="w-5 h-5 text-indigo-300" />
          </div>
          <div>
            <span className="text-xs font-semibold text-white block">
              Last opp bilde av deg selv for å starte
            </span>
            <span className="text-[11px] text-zinc-400 block mt-0.5">
              Originalen vises hele tiden side-ved-side mens du jobber med portrettet!
            </span>
          </div>
        </button>
      )}
    </div>
  );
};
