import React, { useMemo, useRef, useState } from 'react';
import { GENRES, LENSES } from '@agents/studio-graph/catalog';
import { GenreId } from '@agents/types';
import {
  Check,
  Database,
  Download,
  FileDown,
  FileUp,
  FolderPlus,
  Heart,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { exportContactSheet } from '../services/export';
import { ProjectSpec, StudioImageItem } from '../types/studio';

interface GalleryViewProps {
  items: StudioImageItem[];
  projects: ProjectSpec[];
  onUseRecipeInStudio: (item: StudioImageItem) => void;
  onOpenInDarkroom: (item: StudioImageItem) => void;
  onToggleFavorite: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onExportLibraryJson?: () => void;
  onImportLibraryJson?: (file: File) => void;
  onCreateProject?: (name: string) => void;
  onAssignProject?: (itemId: string, projectId: string | null) => void;
}

export const GalleryView: React.FC<GalleryViewProps> = ({
  items,
  projects,
  onUseRecipeInStudio,
  onOpenInDarkroom,
  onToggleFavorite,
  onDeleteItem,
  onExportLibraryJson,
  onImportLibraryJson,
  onCreateProject,
  onAssignProject,
}) => {
  const [genreFilter, setGenreFilter] = useState<'all' | 'favorites' | GenreId>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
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
      if (projectFilter !== 'all' && (item.projectId || 'none') !== projectFilter) {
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
  }, [items, genreFilter, projectFilter, query]);

  return (
    <div className="max-w-[1440px] mx-auto p-4 lg:p-6 space-y-6">
      {/* Toppfilter & Søk */}
      <div className="studio-surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-semibold text-white flex items-center gap-2">
              <span>Studio-galleri & Høykapasitets Arkiv</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 inline-flex items-center gap-1">
                <Database className="w-3 h-3" />
                IndexedDB Lagring
              </span>
            </h1>
            <p className="text-xs text-zinc-400">
              Alle bilder lagres i full oppløsning i nettleserens IndexedDB. Du kan også ta sikkerhetskopi av hele biblioteket til fil (.json).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onExportLibraryJson && (
              <button
                onClick={onExportLibraryJson}
                className="px-3 py-2 rounded-xl bg-[#090B11] hover:bg-white/[0.06] border border-white/10 text-xs text-zinc-200 flex items-center gap-1.5"
              >
                <FileDown className="w-3.5 h-3.5 text-indigo-400" />
                <span>Sikkerhetskopi (.json)</span>
              </button>
            )}
            {filtered.length > 0 && (
              <button
                onClick={() => exportContactSheet(filtered, 'ImageCreator Kontaktkort')}
                className="px-3 py-2 rounded-xl bg-[#090B11] hover:bg-white/[0.06] border border-white/10 text-xs text-zinc-200 flex items-center gap-1.5"
              >
                <FileDown className="w-3.5 h-3.5 text-amber-400" />
                <span>Kontaktkort ({filtered.length})</span>
              </button>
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
                <button
                  onClick={() => importRef.current?.click()}
                  className="px-3 py-2 rounded-xl bg-[#090B11] hover:bg-white/[0.06] border border-white/10 text-xs text-zinc-200 flex items-center gap-1.5"
                >
                  <FileUp className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Importer (.json)</span>
                </button>
              </>
            )}

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Søk i motiver, stiler eller stedsnavn..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-[#090B11] border border-white/[0.08] rounded-xl pl-9 pr-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-indigo-400"
              />
            </div>
          </div>
        </div>

        {/* Sjanger-piller */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setGenreFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
              genreFilter === 'all'
                ? 'bg-indigo-500/25 text-white ring-1 ring-indigo-400/40'
                : 'bg-[#0C0F18] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Alle ({items.length})
          </button>

          <button
            onClick={() => setGenreFilter('favorites')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-1 transition ${
              genreFilter === 'favorites'
                ? 'bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/40'
                : 'bg-[#0C0F18] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Heart className="w-3 h-3 fill-current" />
            <span>Favoritter</span>
          </button>

          {(Object.keys(GENRES) as GenreId[]).map((gId) => (
            <button
              key={gId}
              onClick={() => setGenreFilter(gId)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                genreFilter === gId
                  ? 'bg-indigo-500/25 text-white ring-1 ring-indigo-400/40'
                  : 'bg-[#0C0F18] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {GENRES[gId].shortLabel}
            </button>
          ))}
        </div>

        {/* Prosjekt / Samlings-piller */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 border-t border-white/[0.06]">
          <button
            onClick={() => setProjectFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
              projectFilter === 'all'
                ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                : 'bg-[#0C0F18] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Alle prosjekter
          </button>

          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => setProjectFilter(p.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition ${
                projectFilter === p.id
                  ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                  : 'bg-[#0C0F18] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: p.color }}
              />
              {p.name}
            </button>
          ))}

          {onCreateProject &&
            (showNewProject ? (
              <span className="flex items-center gap-1.5">
                <input
                  autoFocus
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newProjectName.trim()) {
                      onCreateProject(newProjectName);
                      setNewProjectName('');
                      setShowNewProject(false);
                    }
                  }}
                  placeholder="Prosjektnavn…"
                  className="bg-[#090B11] border border-white/[0.1] rounded-lg px-2 py-1.5 text-xs text-zinc-200 w-36 focus:outline-none focus:border-indigo-400"
                />
                <button
                  onClick={() => {
                    if (newProjectName.trim()) {
                      onCreateProject(newProjectName);
                      setNewProjectName('');
                      setShowNewProject(false);
                    }
                  }}
                  className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </span>
            ) : (
              <button
                onClick={() => setShowNewProject(true)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-1.5 bg-[#0C0F18] text-zinc-400 hover:text-emerald-200"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                Nytt prosjekt
              </button>
            ))}
        </div>
      </div>

      {/* Bildegitter */}
      {filtered.length === 0 ? (
        <div className="studio-surface rounded-2xl p-12 text-center">
          <p className="text-sm text-zinc-300">Ingen bilder matchet filteret ditt.</p>
          <button
            onClick={() => {
              setGenreFilter('all');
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

                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span
                      className="px-2 py-0.5 rounded-md text-[10px] font-mono font-medium bg-black/70 backdrop-blur-md text-white border border-white/15"
                    >
                      {g.shortLabel}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-black/70 backdrop-blur-md text-emerald-300 border border-white/10">
                      {item.costNok === 0
                        ? '0 kr'
                        : `${Math.round(item.costNok * 100)} øre`}
                    </span>
                  </div>

                  <button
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

                  {onAssignProject && (
                    <div className="flex items-center gap-1.5 pt-1">
                      <FolderPlus className="w-3 h-3 text-zinc-500 shrink-0" />
                      <select
                        value={item.projectId || 'none'}
                        onChange={(e) =>
                          onAssignProject(
                            item.id,
                            e.target.value === 'none' ? null : e.target.value
                          )
                        }
                        className="bg-[#0C0F18] border border-white/[0.08] rounded-lg px-2 py-1 text-[10px] text-zinc-300 focus:outline-none focus:border-indigo-400"
                      >
                        <option value="none">Ingen samling</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                    <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                      <span>{LENSES[item.lens]?.focalBadge || 'AUTO'}</span>
                      <span>
                        {item.width}×{item.height}px
                      </span>
                      <span>Seed #{item.seed}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onUseRecipeInStudio(item)}
                        className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Bruk oppskrift</span>
                      </button>

                      <button
                        onClick={() => onOpenInDarkroom(item)}
                        className="p-2 rounded-xl bg-[#141826] hover:bg-white/10 text-zinc-300 border border-white/[0.08]"
                        title="Åpne i Mørkerom"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                      </button>

                      <a
                        href={item.imageUrl}
                        download={`imagecreator-${item.seed}.jpg`}
                        className="p-2 rounded-xl bg-[#141826] hover:bg-white/10 text-zinc-300 border border-white/[0.08]"
                        title="Last ned bilde"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>

                      {!item.isShowcasePreset && (
                        <button
                          onClick={() => onDeleteItem(item.id)}
                          className="p-2 rounded-xl bg-[#141826] hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 border border-white/[0.08]"
                          title="Slett fra lokal historikk"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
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
