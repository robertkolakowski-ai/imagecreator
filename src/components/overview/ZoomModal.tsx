import React from 'react';
import { X } from 'lucide-react';
import type { TourChapterId } from './types';
import { AnnotatedScreen } from './AnnotatedScreen';

interface Props {
  chapterId: TourChapterId;
  activePin: number;
  setPin: (n: number) => void;
  onClose: () => void;
}

/** Fullskjerms-modal for et forstørret skjermbilde. */
export const ZoomModal: React.FC<Props> = ({ chapterId, activePin, setPin, onClose }) => {
  return (
    <div
      onClick={() => onClose()}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md p-4 sm:p-8 flex items-center justify-center overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-5xl w-full space-y-3"
      >
        <div className="flex items-center justify-between text-white">
          <span className="text-sm font-semibold">
            Forstørret skjermbilde – klikk på tallene (1–4) for detaljer
          </span>
          <button
            onClick={() => onClose()}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs flex items-center gap-1.5"
          >
            <X className="w-4 h-4" />
            <span>Lukk</span>
          </button>
        </div>
        <AnnotatedScreen chapterId={chapterId} activePin={activePin} setPin={setPin} isModal />
      </div>
    </div>
  );
};
