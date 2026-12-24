import {
  BookOpen,
  Briefcase,
  Film,
  HelpCircle,
  Images,
  Menu,
  Plus,
  Settings,
  Share,
  SlidersHorizontal,
  Sofa,
  Sparkles,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { isAppleMobile, isInstalledApp, useInstallPrompt } from '../services/installApp';
import type { MainTabId } from '../types/studio';

type Icon = React.FC<{ className?: string }>;

const MAIN_TABS: Array<{ id: MainTabId; label: string; icon: Icon }> = [
  { id: 'studio', label: 'Lag', icon: Sparkles },
  { id: 'darkroom', label: 'Rediger', icon: SlidersHorizontal },
  { id: 'gallery', label: 'Bilder', icon: Images },
];

const MORE_TABS: Array<{ id: MainTabId; label: string; hint: string; icon: Icon }> = [
  { id: 'prompts', label: 'Ideer', hint: 'Ferdige beskrivelser du kan bruke', icon: BookOpen },
  { id: 'interior', label: 'Interiør', hint: 'Se rommet ditt i en ny stil', icon: Sofa },
  { id: 'linkedin', label: 'Profilbilde', hint: 'Portrett til LinkedIn og CV', icon: Briefcase },
  { id: 'video', label: 'Video', hint: 'Gi et bilde bevegelse', icon: Film },
  { id: 'overview', label: 'Guide', hint: 'Slik bruker du appen', icon: HelpCircle },
  { id: 'economy', label: 'Innstillinger & Nøkler', hint: 'Nøkler, kode og forbruk', icon: Settings },
];

export const MOBILE_TITLES: Record<MainTabId, string> = {
  studio: 'Lag bilde',
  darkroom: 'Rediger',
  gallery: 'Bilder',
  prompts: 'Ideer',
  interior: 'Interiør',
  linkedin: 'Profilbilde',
  video: 'Video',
  overview: 'Guide',
  guide: 'Guide',
  graph: 'Guide',
  economy: 'Innstillinger',
};

const InstallHelp: React.FC = () => {
  const install = useInstallPrompt();
  if (isInstalledApp()) return null;
  return (
    <section className="rounded-2xl bg-indigo-500/15 p-4 space-y-3">
      <h3 className="text-base font-semibold text-white">Legg appen på hjemskjermen</h3>
      {install ? (
        <button
          type="button"
          onClick={() => void install()}
          className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-base font-semibold text-white"
        >
          Installer appen
        </button>
      ) : isAppleMobile() ? (
        <ol className="space-y-2 text-sm text-zinc-200 list-decimal pl-5">
          <li>
            Trykk på Del <Share aria-hidden className="inline w-4 h-4 -mt-1" /> i nettleseren. I Safari kan den ligge bak de tre prikkene.
          </li>
          <li>
            Velg «Legg til på Hjem-skjerm» <Plus aria-hidden className="inline w-4 h-4 -mt-0.5" />
          </li>
          <li>Trykk «Legg til»</li>
        </ol>
      ) : (
        <p className="text-sm text-zinc-200">
          Åpne menyen i nettleseren, og velg «Installer app» eller «Legg til på startsiden».
        </p>
      )}
      <p className="text-sm text-zinc-300">
        Bilder du har laget uten å logge inn, blir ikke alltid med over i den installerte appen.
      </p>
    </section>
  );
};

interface MobileNavProps {
  activeTab: MainTabId;
  onSelectTab: (tab: MainTabId) => void;
}

/** Bunnmeny på mobil. De andre sidene ligger i arket bak «Mer». */
export const MobileNav: React.FC<MobileNavProps> = ({ activeTab, onSelectTab }) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (moreOpen && dialog && !dialog.open) dialog.showModal();
  }, [moreOpen]);

  const close = () => {
    dialogRef.current?.close();
    setMoreOpen(false);
  };
  const select = (tab: MainTabId) => {
    close();
    onSelectTab(tab);
  };

  const inMore = !MAIN_TABS.some((t) => t.id === activeTab);
  const itemClass = (active: boolean) =>
    `flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium ${
      active ? 'text-white' : 'text-zinc-400'
    }`;
  const iconClass = (active: boolean) =>
    `flex h-7 w-14 items-center justify-center rounded-full ${active ? 'bg-indigo-600' : ''}`;

  return (
    <>
      <nav
        aria-label="Hovedmeny"
        className="lg:hidden fixed inset-x-0 bottom-0 z-40 flex border-t border-white/10 bg-[#0B0D14] pb-[env(safe-area-inset-bottom)]"
      >
        {MAIN_TABS.map(({ id, label, icon: TabIcon }) => (
          <button
            key={id}
            type="button"
            aria-current={activeTab === id ? 'page' : undefined}
            onClick={() => onSelectTab(id)}
            className={itemClass(activeTab === id)}
          >
            <span className={iconClass(activeTab === id)}><TabIcon className="w-5 h-5" /></span>
            {label}
          </button>
        ))}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen(true)}
          className={itemClass(inMore)}
        >
          <span className={iconClass(inMore)}><Menu className="w-5 h-5" /></span>
          Mer
        </button>
      </nav>

      {moreOpen && (
        <dialog
          ref={dialogRef}
          aria-labelledby="mobile-more-title"
          onClose={() => setMoreOpen(false)}
          onClick={(e) => e.target === e.currentTarget && close()}
          className="mobile-sheet"
        >
          <div className="space-y-4 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between">
              <h2 id="mobile-more-title" className="text-lg font-semibold text-white">Mer</h2>
              <button type="button" onClick={close} aria-label="Lukk" className="flex w-11 items-center justify-center text-zinc-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <ul>
              {MORE_TABS.map(({ id, label, hint, icon: TabIcon }) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => select(id)}
                    className="flex w-full items-center gap-4 rounded-xl px-2 py-2.5 text-left active:bg-white/10"
                  >
                    <TabIcon className="w-5 h-5 shrink-0 text-indigo-300" />
                    <span>
                      <span className="block text-base font-medium text-white">{label}</span>
                      <span className="block text-sm text-zinc-400">{hint}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <InstallHelp />
          </div>
        </dialog>
      )}
    </>
  );
};
