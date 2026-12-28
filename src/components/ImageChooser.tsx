import { ImagePlus } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { errorText } from '../services/errors';
import type { StudioImageItem } from '../types/studio';

const PAGE_SIZE = 12;

interface ImageChooserProps {
  items: StudioImageItem[];
  onSelect: (item: StudioImageItem) => void;
  onUpload: (file: File) => Promise<void> | void;
}

/** Velg et bilde: last opp et eget, eller ta et du har fra før. */
export const ImageChooser: React.FC<ImageChooserProps> = ({ items, onSelect, onUpload }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      await onUpload(file);
    } catch (err) {
      setError(errorText(err, 'Kunne ikke lese bildet. Prøv et annet.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void upload(file);
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => fileRef.current?.click()}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-4 text-base font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
      >
        <ImagePlus aria-hidden className="w-5 h-5" />
        {busy ? 'Åpner bildet…' : 'Last opp et bilde'}
      </button>
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      <h3 className="text-sm font-semibold text-white">Eller velg et du har</h3>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {items.slice(0, visible).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item)}
            aria-label={`Velg ${item.title}`}
            className="aspect-square overflow-hidden rounded-xl bg-[#141824] focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
          >
            <img src={item.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      {items.length > visible && (
        <button type="button" onClick={() => setVisible((n) => n + PAGE_SIZE)} className="w-full rounded-xl bg-white/10 px-4 py-3 text-sm font-medium text-white hover:bg-white/15">
          Vis flere
        </button>
      )}
    </div>
  );
};
