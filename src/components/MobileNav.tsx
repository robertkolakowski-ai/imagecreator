import { CircleUserRound, Images, Sparkles } from 'lucide-react';
import React from 'react';
import { type Section, sectionOf, SECTIONS } from '../data/navigation';
import type { MainTabId } from '../types/studio';

const ICONS: Record<Section, React.FC<{ className?: string }>> = {
  create: Sparkles,
  images: Images,
  me: CircleUserRound,
};

interface MobileNavProps {
  activeTab: MainTabId;
  onSelectTab: (tab: MainTabId) => void;
}

/** Bunnmeny på mobil, med de samme tre stedene som toppmenyen på PC. */
export const MobileNav: React.FC<MobileNavProps> = ({ activeTab, onSelectTab }) => (
  <nav
    aria-label="Hovedmeny"
    className="lg:hidden fixed inset-x-0 bottom-0 z-40 flex border-t border-white/10 bg-[#0B0D14] pb-[env(safe-area-inset-bottom)]"
  >
    {SECTIONS.map(({ id, label, home }) => {
      const active = sectionOf(activeTab) === id;
      const SectionIcon = ICONS[id];
      return (
        <button
          key={id}
          type="button"
          aria-current={active ? 'page' : undefined}
          onClick={() => onSelectTab(home)}
          className={`flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium ${
            active ? 'text-white' : 'text-zinc-400'
          }`}
        >
          <span className={`flex h-7 w-14 items-center justify-center rounded-full ${active ? 'bg-indigo-600' : ''}`}>
            <SectionIcon className="w-5 h-5" />
          </span>
          {label}
        </button>
      );
    })}
  </nav>
);
