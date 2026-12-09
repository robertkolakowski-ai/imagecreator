import React from 'react';
import { GENRES } from '@agents/studio-graph/catalog';
import { LazyImage } from '../LazyImage';
import { Badge } from '../ui';
import { MainTabId, StudioImageItem } from '../../types/studio';

interface RecentStripProps {
  items: StudioImageItem[];
  selectedItem: StudioImageItem;
  onLoadItem: (item: StudioImageItem) => void;
  onNavigateTab: (tab: MainTabId) => void;
}

/** Høyre panel: filmrull med nylige bilder (eller eksempler når brukeren ikke har laget noe ennå). */
export const RecentStrip: React.FC<RecentStripProps> = ({ items, selectedItem, onLoadItem, onNavigateTab }) => {
  const userItemCount = items.filter((i) => !i.isShowcasePreset).length;
  return (
      <aside aria-label="Nylige bilder" className="order-3 border-t lg:border-t-0 lg:border-l border-white/[0.07] bg-[#0A0C13] p-3.5 overflow-y-auto lg:max-h-[calc(100vh-3.5rem)]">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            {userItemCount > 0 ? `Nylige bilder (${userItemCount})` : `Eksempler (${items.length})`}
          </span>
          <button
            type="button"
            onClick={() => onNavigateTab('gallery')}
            className="text-[11px] text-indigo-400 hover:text-indigo-300 [@media(pointer:coarse)]:min-h-[44px]"
          >
            Galleri →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-2.5">
          {items.map((item) => {
            const isSelected = item.id === selectedItem.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onLoadItem(item)}
                className={`[@media(pointer:coarse)]:min-h-[44px] group relative rounded-xl overflow-hidden border text-left transition ${
                  isSelected
                    ? 'border-indigo-400 ring-2 ring-indigo-500/30'
                    : 'border-white/[0.07] hover:border-white/20'
                }`}
              >
                <LazyImage
                  src={item.imageUrl}
                  alt={item.title}
                  wrapperClassName="aspect-[16/10]"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                <div className="p-2 bg-[#0F121B]">
                  <span className="text-[11px] font-mono text-indigo-300 flex items-center gap-1.5">
                    {GENRES[item.genre].shortLabel}
                    {item.isShowcasePreset && (
                      <Badge variant="warning" className="font-sans normal-case tracking-normal">Eksempel</Badge>
                    )}
                  </span>
                  <p className="text-[11px] text-zinc-300 truncate mt-0.5">
                    {item.promptNo}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>
  );
};
