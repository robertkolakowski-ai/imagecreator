import React, { useEffect, useRef } from 'react';
import type { StudioImageItem } from '../types/studio';

interface VersionStripProps {
  /** Eldste først. */
  versions: StudioImageItem[];
  selectedId: string;
  onSelect: (item: StudioImageItem) => void;
}

/** Alle versjonene av bildet på rad. Trykk for å gå tilbake til en tidligere. */
export const VersionStrip: React.FC<VersionStripProps> = ({ versions, selectedId, onSelect }) => {
  const listRef = useRef<HTMLDivElement>(null);
  const count = versions.length;
  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    // Ruller bare raden sidelengs, ikke hele siden.
    if (list && active) list.scrollLeft = active.offsetLeft - (list.clientWidth - active.clientWidth) / 2;
  }, [selectedId, count]);
  if (count < 2) return null;
  const current = versions.findIndex((v) => v.id === selectedId);
  return (
    <div className="w-full">
      <p className="mb-1.5 text-sm text-zinc-300">
        Versjon {current + 1} av {count}
      </p>
      <div ref={listRef} role="group" aria-label="Versjoner av bildet" className="relative flex gap-2 overflow-x-auto p-1">
        {versions.map((v, i) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={i === current}
            aria-label={`Versjon ${i + 1}: ${v.title}`}
            onClick={() => onSelect(v)}
            className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl ${i === current ? 'ring-2 ring-indigo-400' : 'opacity-70 hover:opacity-100'}`}
          >
            <img src={v.imageUrl} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
};
