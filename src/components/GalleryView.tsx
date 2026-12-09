import React, { useMemo, useRef, useState } from 'react';
import { GENRES, LENSES } from '@agents/studio-graph/catalog';
import { GenreId } from '@agents/types';
import {
  Database,
  Download,
  FileDown,
  FileUp,
  Heart,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { StudioImageItem } from '../types/studio';
import { LazyImage } from './LazyImage';
import { Badge, Button, Chip, EmptyState, IconButton, TextInput } from './ui';

interface GalleryViewProps {
  items: StudioImageItem[];
  onUseRecipeInStudio: (item: StudioImageItem) => void;
  onOpenInDarkroom: (item: StudioImageItem) => void;
  onToggleFavorite: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onExportLibraryJson?: () => void;
  onImportLibraryJson?: (file: File) => void;
}

export const GalleryView: React.FC<GalleryViewProps> = ({
  items,
  onUseRecipeInStudio,
  onOpenInDarkroom,
  onToggleFavorite,
  onDeleteItem,
  onExportLibraryJson,
  onImportLibraryJson,
}) => {
  const [genreFilter, setGenreFilter] = useState<'all' | 'favorites' | GenreId>('all');
  const [query, setQuery] = useState('');
  const importRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (genreFilter === 'favorites' && !item.isFavorite) return false;
      if (
        genreFilter !== 'all' &&
        genreFilter !== 'favorites' &&
        item.genre !== genreFilter
      ) {
        return false;
      }
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          item.promptNo.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          GENRES[item.genre].label.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, genreFilter, query]);

  return (
    <div className="max-w-[1440px] mx-auto p-4 lg:p-6 space-y-6">
      {/* Toppfilter & Søk */}
      <div className="studio-surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-semibold text-white flex items-center gap-2">
              <span>Studio-galleri & Høykapasitets Arkiv</span>
              <Badge variant="success" className="font-mono">
                <Database className="w-3 h-3" aria-hidden="true" />
                IndexedDB Lagring
              </Badge>
            </h1>
            <p className="text-xs text-zinc-400">
              Alle bilder lagres i full oppløsning i nettleserens IndexedDB. Du kan også ta sikkerhetskopi av hele biblioteket til fil (.json).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onExportLibraryJson && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onExportLibraryJson}
                icon={<FileDown className="w-3.5 h-3.5 text-indigo-400" aria-hidden="true" />}
              >
                Sikkerhetskopi (.json)
              </Button>
            )}
            {onImportLibraryJson && (
              <>
                <input
                  ref={importRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportLibraryJson(f);
                  }}
                  className="hidden"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => importRef.current?.click()}
                  icon={<FileUp className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />}
                >
                  Importer (.json)
                </Button>
              </>
            )}

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <TextInput
                type="search"
                aria-label="Søk i galleriet"
                placeholder="Søk i motiver, stiler eller stedsnavn..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-9 pr-3 py-2 text-xs rounded-xl"
              />
            </div>
          </div>
        </div>

        {/* Sjanger-piller */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Filtrer etter sjanger">
          <Chip
            pressed={genreFilter === 'all'}
            onClick={() => setGenreFilter('all')}
            className="whitespace-nowrap"
          >
            Alle ({items.length}{items.some((i) => i.isShowcasePreset) ? ', inkl. eksempler' : ''})
          </Chip>

          <Chip
            pressed={genreFilter === 'favorites'}
            onClick={() => setGenreFilter('favorites')}
            className="whitespace-nowrap"
          >
            <Heart className="w-3 h-3 fill-current" aria-hidden="true" />
            <span>Favoritter</span>
          </Chip>

          {(Object.keys(GENRES) as GenreId[]).map((gId) => (
            <Chip
              key={gId}
              pressed={genreFilter === gId}
              onClick={() => setGenreFilter(gId)}
              className="whitespace-nowrap"
            >
              {GENRES[gId].shortLabel}
            </Chip>
          ))}
        </div>
      </div>

      {/* Bildegitter */}
      {filtered.length === 0 ? (
        <EmptyState
          className="studio-surface rounded-2xl"
          title="Ingen bilder matchet filteret ditt."
          action={
            <Button
              onClick={() => {
                setGenreFilter('all');
                setQuery('');
              }}
            >
              Vis alle bilder
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const g = GENRES[item.genre];
            return (
              <article
                key={item.id}
                className="studio-card rounded-2xl overflow-hidden flex flex-col justify-between group"
              >
                <div className="relative">
                  <LazyImage
                    src={item.imageUrl}
                    alt={item.title}
                    wrapperClassName="aspect-[16/10] bg-[#0B0D14]"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-500"
                  />

                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span
                      className="px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-black/70 backdrop-blur-md text-white border border-white/15"
                    >
                      {g.shortLabel}
                    </span>
                    {item.isShowcasePreset ? (
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-black/70 backdrop-blur-md text-amber-200 border border-amber-400/40">
                        Eksempel
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-black/70 backdrop-blur-md text-emerald-300 border border-white/10">
                        {item.costNok === 0
                          ? '0 kr'
                          : `${Math.round(item.costNok * 100)} øre`}
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => onToggleFavorite(item.id)}
                    aria-label={item.isFavorite ? 'Fjern fra favoritter' : 'Legg til i favoritter'}
                    aria-pressed={Boolean(item.isFavorite)}
                    className={`absolute top-3 right-3 p-2 [@media(pointer:coarse)]:p-3 rounded-full backdrop-blur-md border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 ${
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

                  <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
                      <span>{LENSES[item.lens]?.focalBadge || 'AUTO'}</span>
                      <span>
                        {item.width}×{item.height}px
                      </span>
                      <span>Seed #{item.seed}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        onClick={() => onUseRecipeInStudio(item)}
                        icon={<Sparkles className="w-3.5 h-3.5" aria-hidden="true" />}
                        className="flex-1 py-2"
                      >
                        Bruk oppskrift
                      </Button>

                      <IconButton
                        onClick={() => onOpenInDarkroom(item)}
                        className="bg-[#141826] border border-white/[0.08]"
                        title="Åpne i Mørkerom"
                        aria-label="Åpne i Mørkerom"
                        icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
                      />

                      <a
                        href={item.imageUrl}
                        download={`imagecreator-${item.seed}.jpg`}
                        className="inline-flex items-center justify-center w-9 h-9 [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:min-h-[44px] rounded-lg bg-[#141826] hover:bg-white/10 text-zinc-300 border border-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
                        title="Last ned bilde"
                        aria-label="Last ned bilde"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>

                      {!item.isShowcasePreset && (
                        <IconButton
                          onClick={() => onDeleteItem(item.id)}
                          className="bg-[#141826] border border-white/[0.08] hover:bg-rose-500/20 hover:text-rose-300"
                          title="Slett fra lokal historikk"
                          aria-label="Slett fra lokal historikk"
                          icon={<Trash2 className="w-3.5 h-3.5" />}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
