import React from 'react';
import { Check } from 'lucide-react';
import type { StudioImageItem } from '../../types/studio';

interface Props {
  item: StudioImageItem;
  savedNotice: string | null;
  toolError: string | null;
}

/** Lagret-melding, feilmelding og eksempelbilde-varsel. */
export const DarkroomNotices: React.FC<Props> = ({ item, savedNotice, toolError }) => {
  return (
    <>
      {savedNotice && (
        <div className="mb-3 px-4 py-2 rounded-xl bg-emerald-950/85 border border-emerald-400/40 text-xs text-emerald-200 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{savedNotice}</span>
        </div>
      )}

      {toolError && (
        <div className="mb-3 px-4 py-2 rounded-xl bg-rose-950/85 border border-rose-500/40 text-xs text-rose-200">
          {toolError}
        </div>
      )}

      {item.isShowcasePreset && (
        <div className="mb-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200">
          <span className="font-semibold">Eksempelbilde</span>
          <span className="text-amber-200/70">
            Dette er ikke ditt eget bilde. Velg eller lag et bilde i Studio for å jobbe med dine
            egne.
          </span>
        </div>
      )}
    </>
  );
};
