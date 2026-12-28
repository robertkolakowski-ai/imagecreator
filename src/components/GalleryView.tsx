import React, { useMemo, useState } from 'react';
import { GENRES, LENSES } from '@agents/studio-graph/catalog';
import {
  Film,
  Heart,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { itemKind, type ItemKind } from '../services/itemKind';
import { saveMedia } from '../services/saveImage';
import { StudioImageItem } from '../types/studio';

interface GalleryViewProps {
  items: StudioImageItem[];
  /** Bildene lagres også i brukerens konto. */
  cloudSaved?: boolean;
  onUseRecipeInStudio: (item: StudioImageItem) => void;
  onOpenInDarkroom: (item: StudioImageItem) => void;
  onToggleFavorite: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onMakeVideo: (item: StudioImageItem) => void;
}

const actionClass = 'min-h-11 rounded-xl bg-white/10 px-2 text-sm font-medium text-white hover:bg-white/15';
type Filter = 'all' | 'favorites' | Exclude<ItemKind, 'example'>;
const KIND_FILTERS: Array<{ id: Exclude<ItemKind, 'example'>; label: string }> = [
  { id: 'made', label: 'Laget' },
  { id: 'edited', label: 'Endret' },
  { id: 'portrait', label: 'Profilbilde' },
  { id: 'uploaded', label: 'Lastet opp' },
];

const pillClass = (active: boolean) =>
  `min-h-11 shrink-0 whitespace-nowrap rounded-xl px-4 text-sm font-medium ${
    active ? 'bg-indigo-600 text-white' : 'bg-white/10 text-zinc-200 hover:bg-white/15'
  }`;

const menuClass =
  'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-zinc-200 hover:bg-white/[0.07]';

export const GalleryView: React.FC<GalleryViewProps> = ({
  items,
  cloudSaved = false,
  onUseRecipeInStudio,
  onOpenInDarkroom,
  onToggleFavorite,
  onDeleteItem,
  onMakeVideo,
}) => {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [showExamples, setShowExamples] = useState(false);

  const own = useMemo(() => items.filter((item) => !item.isShowcasePreset), [items]);
  // Eksemplene er til hjelp før man har egne bilder. Etterpå kan de hentes fram igjen.
  const visible = own.length === 0 || showExamples ? items : own;
  const kinds = useMemo(() => new Set(own.map(itemKind)), [own]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visible.filter((item) => {
      if (filter === 'favorites' && !item.isFavorite) return false;
      if (filter !== 'all' && filter !== 'favorites' && itemKind(item) !== filter) return false;
      return (
        !q ||
        item.promptNo.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        GENRES[item.genre].label.toLowerCase().includes(q)
      );
    });
  }, [visible, filter, query]);

  return (
    <div className="max-w-[1440px] mx-auto p-4 lg:p-6 space-y-6">
      {/* Toppfilter & Søk */}
      <div className="studio-surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <p className="text-sm text-zinc-300">
            {cloudSaved ? 'Bildene er lagret i kontoen din.' : 'Bildene ligger bare i denne nettleseren.'}
          </p>
          <div>
            <div className="relative order-first lg:order-none w-full lg:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Søk i bildene"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-[#090B11] border border-white/[0.08] rounded-xl pl-9 pr-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-indigo-400"
              />
            </div>
          </div>
        </div>

        <div role="group" aria-label="Vis" className="flex items-center gap-2 overflow-x-auto pb-1">
          <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')} className={pillClass(filter === 'all')}>
            Alle ({visible.length})
          </button>
          <button type="button" aria-pressed={filter === 'favorites'} onClick={() => setFilter('favorites')} className={`${pillClass(filter === 'favorites')} flex items-center gap-1.5`}>
            <Heart aria-hidden className="h-3.5 w-3.5 fill-current" />
            Favoritter
          </button>
          {KIND_FILTERS.filter(({ id }) => kinds.has(id) || filter === id).map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={pillClass(filter === id)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Bildegitter */}
      {filtered.length === 0 ? (
        <div className="studio-surface rounded-2xl p-12 text-center">
          <p className="text-sm text-zinc-300">Fant ingen bilder her.</p>
          <button
            onClick={() => {
              setFilter('all');
              setQuery('');
            }}
            className="mt-3 px-4 py-2 rounded-xl bg-indigo-600 text-xs font-medium text-white"
          >
            Vis alle bilder
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const g = GENRES[item.genre];
            return (
              <article
                key={item.id}
                className="studio-card rounded-2xl overflow-hidden flex flex-col justify-between group"
              >
                <div className="relative aspect-[16/10] bg-[#0B0D14] overflow-hidden">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-500"
                  />

                  {item.isShowcasePreset && (
                    <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md text-xs bg-black/70 text-white">Eksempel</span>
                  )}

                  <button
                    type="button"
                    aria-label={item.isFavorite ? 'Fjern fra favoritter' : 'Legg i favoritter'}
                    aria-pressed={item.isFavorite}
                    onClick={() => onToggleFavorite(item.id)}
                    className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md border transition ${
                      item.isFavorite
                        ? 'bg-rose-500/80 border-rose-300/40 text-white'
                        : 'bg-black/55 border-white/15 text-zinc-300 hover:text-white'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${item.isFavorite ? 'fill-current' : ''}`}
                    />
                  </button>
                </div>

                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-100 line-clamp-1">
                      {item.title}
                    </h2>
                    <p className="text-xs text-zinc-400 line-clamp-2 mt-1 leading-relaxed">
                      «{item.promptNo}»
                    </p>
                  </div>

                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-3 gap-2">
                      <button type="button" onClick={() => onOpenInDarkroom(item)} className={actionClass}>
                        Endre
                      </button>
                      <button
                        type="button"
                        onClick={() => void saveMedia(item.imageUrl, `imagecreator-${item.seed}.jpg`)}
                        className={actionClass}
                      >
                        Lagre
                      </button>
                      <button
                        type="button"
                        aria-expanded={openId === item.id}
                        onClick={() => setOpenId((id) => (id === item.id ? null : item.id))}
                        className={actionClass}
                      >
                        Mer
                      </button>
                    </div>
                    {openId === item.id && (
                      <div className="space-y-2">
                        <button type="button" onClick={() => onUseRecipeInStudio(item)} className={menuClass}>
                          <Sparkles aria-hidden className="w-4 h-4 text-indigo-300" /> Lag et nytt med samme beskrivelse
                        </button>
                        <button type="button" onClick={() => onMakeVideo(item)} className={menuClass}>
                          <Film aria-hidden className="w-4 h-4 text-indigo-300" /> Lag video
                        </button>
                        {!item.isShowcasePreset && (
                          <button type="button" onClick={() => onDeleteItem(item.id)} className={menuClass}>
                            <Trash2 aria-hidden className="w-4 h-4 text-rose-300" /> Slett
                          </button>
                        )}
                        <p className="px-3 text-xs text-zinc-400">
                          {g.shortLabel}, {item.width} × {item.height} px, {LENSES[item.lens]?.label ?? 'automatisk linse'}, {item.costNok === 0 ? 'gratis' : `${Math.round(item.costNok * 100)} øre`}, seed {item.seed}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {own.length > 0 && (
        <button type="button" onClick={() => setShowExamples((v) => !v)} className="mx-auto block min-h-11 px-4 text-sm text-indigo-300 underline underline-offset-4 hover:text-white">
          {showExamples ? 'Skjul eksemplene' : 'Vis eksemplene'}
        </button>
      )}
    </div>
  );
};
