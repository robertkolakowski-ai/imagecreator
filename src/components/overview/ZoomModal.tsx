import React from 'react';
import { Dialog } from '../ui';
import { AnnotatedScreen } from './AnnotatedScreen';
import type { TourChapterId } from './types';

interface Props {
  chapterId: TourChapterId;
  activePin: number;
  setPin: (n: number) => void;
  onClose: () => void;
}

/** Forstørret skjermbilde (Dialog: fokusfelle, Escape og fokus tilbake). */
export const ZoomModal: React.FC<Props> = ({ chapterId, activePin, setPin, onClose }) => (
  <Dialog
    open
    onClose={onClose}
    title="Forstørret skjermbilde – klikk på tallene (1–4) for detaljer"
    className="!max-w-5xl"
  >
    <AnnotatedScreen chapterId={chapterId} activePin={activePin} setPin={setPin} isModal />
  </Dialog>
);
