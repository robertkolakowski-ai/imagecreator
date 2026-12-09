import React from 'react';
import { Dialog } from '../ui';

interface Props {
  originalUrl: string;
  workingUrl: string;
  onClose: () => void;
}

/** Stor før/etter-inspeksjon (Dialog: fokusfelle, Escape og fokus tilbake til utløseren). */
export const FullPreviewModal: React.FC<Props> = ({ originalUrl, workingUrl, onClose }) => (
  <Dialog
    open
    onClose={onClose}
    title="Side-ved-Side Inspeksjon i Full Størrelse (Original vs. Ditt Portrett)"
    className="!max-w-5xl"
  >
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="space-y-1.5 text-center">
        <span className="text-xs font-mono text-zinc-400">ORIGINAL (Urørt referanse)</span>
        <img
          src={originalUrl}
          alt="Originalbilde før endring"
          decoding="async"
          className="max-h-[60vh] mx-auto rounded-xl object-contain border border-white/10"
        />
      </div>
      <div className="space-y-1.5 text-center">
        <span className="text-xs font-mono text-emerald-300">AKTIVT PORTRETT</span>
        <img
          src={workingUrl}
          alt="Bilde etter endring"
          decoding="async"
          className="max-h-[60vh] mx-auto rounded-xl object-contain border border-indigo-400/35"
        />
      </div>
    </div>
  </Dialog>
);
