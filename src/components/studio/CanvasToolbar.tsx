import React, { useState } from 'react';
import { GENRES } from '@agents/studio-graph/catalog';
import {
  ArrowUpRight,
  Columns2,
  Download,
  Eye,
  Film,
  Heart,
  Maximize2,
  MoreHorizontal,
  ScanEye,
  SlidersHorizontal,
  Wand2,
} from 'lucide-react';
import { MainTabId, StudioImageItem } from '../../types/studio';
import { isInteriorItem } from '../../services/interiorItem';

interface CanvasToolbarProps {
  selectedItem: StudioImageItem;
  splitCompareMode: boolean;
  onToggleSplit: () => void;
  onRunCritique: () => void;
  onUpgradeSameSeed: () => void;
  onTogglePromptInspector: () => void;
  onOpenLightbox: () => void;
  onEditWithKontext: () => void;
  onLoadItem: (item: StudioImageItem) => void;
  onOpenInDarkroom: (item: StudioImageItem) => void;
  onNavigateTab: (tab: MainTabId) => void;
  onToggleFavorite: (id: string) => void;
}

function downloadQuick(item: StudioImageItem) {
  const link = document.createElement('a');
  link.href = item.imageUrl;
  link.download = `imagecreator-${item.genre}-${item.seed}.jpg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/** Verktøylinjen under bildet: de viktigste handlingene pluss «Mer»-menyen. */
export const CanvasToolbar: React.FC<CanvasToolbarProps> = ({
  selectedItem,
  splitCompareMode,
  onToggleSplit,
  onRunCritique,
  onUpgradeSameSeed,
  onTogglePromptInspector,
  onOpenLightbox,
  onEditWithKontext,
  onLoadItem,
  onOpenInDarkroom,
  onNavigateTab,
  onToggleFavorite,
}) => {
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const handleDownloadQuick = () => downloadQuick(selectedItem);
  return (
      <div className="mt-3 w-full flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-zinc-400">
          <span className="px-2 py-0.5 rounded bg-white/[0.04] text-zinc-300">
            {GENRES[selectedItem.genre].shortLabel}
          </span>
          <span>
            {selectedItem.width}×{selectedItem.height}
          </span>
          <span>·</span>
          <span>Seed #{selectedItem.seed}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 relative">
          {isInteriorItem(selectedItem) && (
            <>
              <button type="button" onClick={() => onLoadItem(selectedItem)} className="px-3 py-1.5 rounded-lg text-xs bg-cyan-900/50 hover:bg-cyan-800 text-cyan-100 border border-cyan-400/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 [@media(pointer:coarse)]:min-h-[44px]">Bruk brief på nytt</button>
              <span className="text-[11px] text-zinc-400">Ny generering kan endre rom og møbler. Leverandør velges i økonomi.</span>
            </>
          )}
          <button
            type="button"
            onClick={onEditWithKontext}
            title="Bruk dette bildet som kilde og beskriv hva du vil endre"
            className="px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 bg-[#10131D] hover:bg-white/[0.08] text-zinc-200 border border-white/[0.08] transition [@media(pointer:coarse)]:min-h-[44px]"
          >
            <Wand2 className="w-3.5 h-3.5 text-indigo-400" />
            <span>Rediger bildet</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenInDarkroom(selectedItem)}
            className="px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 bg-[#10131D] hover:bg-white/[0.08] text-zinc-200 border border-white/[0.08] transition [@media(pointer:coarse)]:min-h-[44px]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-violet-400" />
            <span>Mørkerom & Pensel</span>
          </button>

          <button
            type="button"
            aria-label="Vis fullskjerm"
            onClick={onOpenLightbox}
            className="p-1.5 rounded-lg bg-[#10131D] border border-white/[0.08] text-zinc-300 hover:text-white transition [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:items-center [@media(pointer:coarse)]:justify-center"
            title="Fullskjermsvisning"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleDownloadQuick}
            className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white transition [@media(pointer:coarse)]:min-h-[44px]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Last ned</span>
          </button>

          {/* Ryddig «Flere verktøy»-meny for spesialfunksjoner */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMoreMenuOpen((v) => !v)}
              className={`[@media(pointer:coarse)]:min-h-[44px] px-2.5 py-1.5 rounded-lg text-xs border flex items-center gap-1 transition ${
                moreMenuOpen
                  ? 'bg-indigo-500/25 border-indigo-400 text-white'
                  : 'bg-[#10131D] border-white/[0.08] text-zinc-300 hover:text-white'
              }`}
              title="Flere bildeverktøy"
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mer</span>
            </button>

            {moreMenuOpen && (
              <div className="absolute right-0 bottom-full mb-2 w-60 rounded-xl bg-[#0F121D] border border-white/15 shadow-2xl p-1.5 z-30 space-y-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    onToggleSplit();
                    setMoreMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left [@media(pointer:coarse)]:min-h-[44px]"
                >
                  <Columns2 className="w-3.5 h-3.5 text-indigo-400" />
                  <span>
                    {splitCompareMode
                      ? 'Skjul Før / Etter-splitt'
                      : 'Før / Etter sammenligning'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    onRunCritique();
                  }}
                  className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left [@media(pointer:coarse)]:min-h-[44px]"
                >
                  <ScanEye className="w-3.5 h-3.5 text-emerald-400" />
                  <span>AI Foto-Regissør (Bildekritikk)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    onUpgradeSameSeed();
                  }}
                  className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left [@media(pointer:coarse)]:min-h-[44px]"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-amber-400" />
                  <span>Oppskaler til Studio HD / 4K</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    onNavigateTab('video');
                  }}
                  className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left [@media(pointer:coarse)]:min-h-[44px]"
                >
                  <Film className="w-3.5 h-3.5 text-sky-400" />
                  <span>Lag 5s Video av bildet</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onToggleFavorite(selectedItem.id);
                    setMoreMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left [@media(pointer:coarse)]:min-h-[44px]"
                >
                  <Heart
                    className={`w-3.5 h-3.5 text-rose-400 ${
                      selectedItem.isFavorite ? 'fill-current' : ''
                    }`}
                  />
                  <span>
                    {selectedItem.isFavorite
                      ? 'Fjern fra favoritter'
                      : 'Lagre som favoritt'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onTogglePromptInspector();
                    setMoreMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-lg hover:bg-white/[0.07] text-zinc-200 flex items-center gap-2 text-left border-t border-white/[0.06] [@media(pointer:coarse)]:min-h-[44px]"
                >
                  <Eye className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Vis AI-oppskrift (Engelsk prompt)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
  );
};
