import React from 'react';
import { Maximize2 } from 'lucide-react';
import { AgentsScreen } from './AgentsScreen';
import { DarkroomScreen } from './DarkroomScreen';
import { LinkedInScreen } from './LinkedInScreen';
import { StudioScreen } from './StudioScreen';
import type { TourChapterId } from './types';
import { VideoScreen } from './VideoScreen';

const WINDOW_TITLES: Record<TourChapterId, string> = {
  studio: 'Skaperstudio',
  linkedin: 'LinkedIn Studio',
  darkroom: 'Mørkerom & Pensel',
  video: 'Video Studio',
  agents: '6-Noders AI-Arkitektur',
};

interface Props {
  chapterId: TourChapterId;
  activePin: number;
  setPin: (n: number) => void;
  /** Vises kun i inline-varianten (ikke i modalen). */
  onZoom?: () => void;
  isModal?: boolean;
}

/** Programvindu-ramme rundt et illustrert, interaktivt skjermbilde for ett kapittel. */
export const AnnotatedScreen: React.FC<Props> = ({
  chapterId,
  activePin,
  setPin,
  onZoom,
  isModal = false,
}) => {
  const screenProps = { activePin, setPin };
  return (
    <div
      className={`rounded-2xl overflow-hidden bg-[#080A11] border border-white/15 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.9)] select-none ${
        isModal ? 'w-full' : ''
      }`}
    >
      {/* Programvindu-topplinje */}
      <div className="h-8 px-3 bg-[#0E111B] border-b border-white/[0.08] flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500/75" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400/75" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/75" />
          <span className="ml-2 font-mono text-zinc-400">
            ImageCreator Pro Studio · {WINDOW_TITLES[chapterId]}
          </span>
        </div>

        {!isModal && onZoom && (
          <button
            type="button"
            onClick={onZoom}
            className="text-zinc-400 hover:text-white flex items-center gap-1 font-mono"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Forstørr</span>
          </button>
        )}
      </div>

      {chapterId === 'studio' && <StudioScreen {...screenProps} />}
      {chapterId === 'linkedin' && <LinkedInScreen {...screenProps} />}
      {chapterId === 'darkroom' && <DarkroomScreen {...screenProps} />}
      {chapterId === 'video' && <VideoScreen {...screenProps} />}
      {chapterId === 'agents' && <AgentsScreen {...screenProps} />}
    </div>
  );
};
