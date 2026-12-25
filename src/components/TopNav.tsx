import { Aperture, ChevronLeft } from 'lucide-react';
import React from 'react';
import { ME_PAGES, parentOf, sectionOf, SECTIONS, TASKS, TITLES } from '../data/navigation';
import type { MainTabId } from '../types/studio';

interface TopNavProps {
  activeTab: MainTabId;
  onSelectTab: (tab: MainTabId) => void;
  account?: React.ReactNode;
}

export const TopNav: React.FC<TopNavProps> = ({ activeTab, onSelectTab, account }) => {
  const section = sectionOf(activeTab);
  const parent = parentOf(activeTab);
  const subPages =
    section === 'create' && activeTab !== 'start'
      ? TASKS.map((t) => t.id)
      : section === 'me' && activeTab !== 'me'
        ? ME_PAGES
        : [];

  return (
    <header className="sticky top-0 z-40 pt-[env(safe-area-inset-top)] border-b border-white/[0.07] bg-[#090B11]/95 backdrop-blur-xl">
      <div className="flex h-14 items-center justify-between gap-2 px-3 lg:px-5">
        <div className="flex min-w-0 items-center lg:hidden">
          {parent && (
            <button
              type="button"
              onClick={() => onSelectTab(parent)}
              aria-label={`Tilbake til ${TITLES[parent]}`}
              className="-ml-1 text-zinc-200"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}
          <h1 className="truncate pl-1 text-lg font-semibold tracking-tight">{TITLES[activeTab]}</h1>
        </div>

        <button
          type="button"
          onClick={() => onSelectTab('start')}
          className="hidden lg:flex items-center gap-2"
        >
          <span className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <Aperture aria-hidden className="w-4 h-4 text-white" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-zinc-100">ImageCreator</span>
        </button>

        <nav aria-label="Hovedmeny" className="hidden lg:flex items-center gap-1">
          {SECTIONS.map(({ id, label, home }) => (
            <button
              key={id}
              type="button"
              aria-current={section === id ? 'page' : undefined}
              onClick={() => onSelectTab(home)}
              className={`rounded-lg px-5 py-2 text-sm font-medium transition ${
                section === id ? 'bg-indigo-600 text-white' : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="flex shrink-0 items-center lg:min-w-[8rem] lg:justify-end">{account}</div>
      </div>

      {subPages.length > 0 && (
        <nav aria-label={TITLES[section === 'me' ? 'me' : 'start']} className="hidden lg:flex h-11 items-center justify-center gap-1 border-t border-white/[0.05]">
          {subPages.map((id) => (
            <button
              key={id}
              type="button"
              aria-current={activeTab === id ? 'page' : undefined}
              onClick={() => onSelectTab(id)}
              className={`h-full border-b-2 px-4 text-sm transition ${
                activeTab === id ? 'border-indigo-400 text-white' : 'border-transparent text-zinc-400 hover:text-white'
              }`}
            >
              {TITLES[id]}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
};
