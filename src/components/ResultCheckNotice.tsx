import { Check, ScanSearch, X } from 'lucide-react';
import React from 'react';
import { formatOre } from '@agents/studio-graph/imageModels';
import type { ResultCheck } from '../services/resultCheck';
import type { StudioImageItem } from '../types/studio';
import { withPrice } from './ImageModelPicker';

interface ResultCheckNoticeProps {
  check: ResultCheck | null;
  item: StudioImageItem;
  busy: boolean;
  onRetry: (check: ResultCheck) => void;
  onClose: () => void;
}

/** Sier fra når bildet ikke ble som bestilt. Et nytt forsøk koster penger, så det starter aldri av seg selv. */
export const ResultCheckNotice: React.FC<ResultCheckNoticeProps> = ({ check, item, busy, onRetry, onClose }) => {
  if (check?.itemId !== item.id) return null;
  if (check.status !== 'problem') {
    const Icon = check.status === 'match' ? Check : ScanSearch;
    return (
      <p role="status" className="flex w-full items-center gap-2 text-sm text-zinc-300">
        <Icon aria-hidden className="h-4 w-4 shrink-0 text-indigo-300" />
        {check.status === 'match' ? 'Sjekket: Fant ingen tydelige feil.' : 'Sjekker om bildet ble som du ba om…'}
      </p>
    );
  }
  return (
    <div role="status" className="flex w-full items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-950/60 py-3 pl-4 pr-2 text-sm text-amber-50">
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-base font-semibold text-white">{check.problemNo}</p>
        <p>Bildet er lagret. Vil du prøve igjen?</p>
        <button
          type="button"
          disabled={busy}
          onClick={() => onRetry(check)}
          className="min-h-11 rounded-xl bg-indigo-600 px-4 font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {withPrice('Prøv igjen', `Ca. ${formatOre(item.costOre)}`)}
        </button>
      </div>
      <button type="button" aria-label="Lukk" onClick={onClose} className="flex h-11 w-11 shrink-0 items-center justify-center text-amber-100 hover:text-white">
        <X aria-hidden className="h-5 w-5" />
      </button>
    </div>
  );
};
