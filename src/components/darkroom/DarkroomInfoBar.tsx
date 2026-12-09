import React from 'react';
import type { DarkroomAdjustments, StudioImageItem } from '../../types/studio';
import type { DarkroomToolTab } from './constants';

interface Props {
  item: StudioImageItem;
  toolTab: DarkroomToolTab;
  adj: DarkroomAdjustments;
  cutoutProvider: string;
  estOutW: number;
  estOutH: number;
}

/** Bunn-info: originalstørrelse og eksport-mål. */
export const DarkroomInfoBar: React.FC<Props> = ({
  item,
  toolTab,
  adj,
  cutoutProvider,
  estOutW,
  estOutH,
}) => {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-zinc-400 font-mono">
      <span>
        Original: {item.width}×{item.height}px
      </span>
      <span>·</span>
      <span className="text-indigo-300">
        {toolTab === 'inpaint'
          ? 'Piksel-lås aktiv: Alt utenfor penselen forblir 100 % urørt'
          : toolTab === 'cutout'
            ? cutoutProvider || 'BiRefNet Presisjons-utklipp'
            : `Eksport-mål: ${estOutW}×${estOutH}px (${adj.upscaleFactor}x)`}
      </span>
    </div>
  );
};
