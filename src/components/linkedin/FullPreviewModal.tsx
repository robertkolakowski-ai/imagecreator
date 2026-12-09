import React from 'react';
import { X } from 'lucide-react';

interface Props {
  originalUrl: string;
  workingUrl: string;
  onClose: () => void;
}

/** Stor fullskjerms før/etter-inspeksjon. */
export const FullPreviewModal: React.FC<Props> = ({ originalUrl, workingUrl, onClose }) => {
  return (
    <div
      onClick={() => onClose()}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md p-4 sm:p-8 flex items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-5xl w-full bg-[#0D101A] border border-white/15 rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-white">
            Side-ved-Side Inspeksjon i Full Størrelse (Original vs. Ditt Portrett)
          </span>
          <button
            type="button"
            onClick={() => onClose()}
            className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            <span>Lukk</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 text-center">
            <span className="text-xs font-mono text-zinc-400">
              ORIGINAL (Urørt referanse)
            </span>
            <img
              src={originalUrl}
              alt="Originalbilde før endring"
              className="max-h-[68vh] mx-auto rounded-xl object-contain border border-white/10"
            />
          </div>
          <div className="space-y-1.5 text-center">
            <span className="text-xs font-mono text-emerald-300">
              AKTIVT PORTRETT
            </span>
            <img
              src={workingUrl}
              alt="Bilde etter endring"
              className="max-h-[68vh] mx-auto rounded-xl object-contain border border-indigo-400/35"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
