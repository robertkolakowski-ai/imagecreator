import React, { useEffect, useState } from 'react';
import { countGuestLibrary, hasGuestKeysToMove } from '../services/guestLibrary';

const dismissedKey = (userId: string, withKeys: boolean) =>
  `imagecreator_guest_prompt_dismissed${withKeys ? '_keys' : ''}:${userId}`;

export const GuestLibraryBanner: React.FC<{ userId: string; onMove: () => void }> = ({ userId, onMove }) => {
  const [found, setFound] = useState<string | null>(null);

  const [withKeys] = useState(() => hasGuestKeysToMove(userId));

  useEffect(() => {
    if (localStorage.getItem(dismissedKey(userId, withKeys))) return;
    let active = true;
    void countGuestLibrary().then(({ images, recipes, projects }) => {
      const parts = [
        withKeys && 'nøkler',
        images && `${images} ${images === 1 ? 'bilde' : 'bilder'}`,
        recipes && `${recipes} ${recipes === 1 ? 'oppskrift' : 'oppskrifter'}`,
        projects && `${projects} ${projects === 1 ? 'interiørprosjekt' : 'interiørprosjekter'}`,
      ].filter(Boolean);
      if (active && parts.length) setFound(parts.join(', '));
    });
    return () => { active = false; };
  }, [userId, withKeys]);

  if (!found) return null;
  return (
    <div role="region" aria-label="Innhold uten konto" className="bg-indigo-950/60 border-b border-indigo-400/20 px-4 py-3 flex flex-wrap items-center justify-center gap-3 text-sm text-zinc-200">
      <p>Denne nettleseren har {found} fra før du logget inn. Er de dine, kan du flytte dem til kontoen din.</p>
      <button type="button" onClick={onMove} className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white">Flytt til kontoen min</button>
      <button
        type="button"
        onClick={() => { localStorage.setItem(dismissedKey(userId, withKeys), '1'); setFound(null); }}
        className="text-xs text-zinc-400 hover:text-white"
      >
        La dem ligge
      </button>
    </div>
  );
};
