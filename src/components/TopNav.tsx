import React, { useEffect, useRef, useState } from 'react';
import {
  Aperture,
  BookOpen,
  Briefcase,
  Compass,
  Film,
  HelpCircle,
  Lock,
  MoreHorizontal,
  X,
  Settings,
  Sofa,
  SlidersHorizontal,
  Sparkles,
  Unlock,
} from 'lucide-react';
import { MainTabId, ProviderApiKeys } from '../types/studio';

interface TopNavProps {
  activeTab: MainTabId;
  onSelectTab: (tab: MainTabId) => void;
  totalSpentNok: number;
  /** Antall bilder brukeren selv har laget (uten eksempelbilder). */
  generatedCount: number;
  apiKeys: ProviderApiKeys;
  serverPinProtected?: boolean;
  serverPinUnlocked?: boolean;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  totalSpentNok,
  generatedCount,
  apiKeys,
  serverPinProtected = false,
  serverPinUnlocked = true,
}) => {
  const hasProKey = Boolean(
    apiKeys.falKey.trim() ||
      apiKeys.togetherKey.trim() ||
      apiKeys.openaiKey.trim() ||
      apiKeys.geminiKey.trim() ||
      (serverPinProtected && serverPinUnlocked)
  );
  const hasAnyKey = Boolean(hasProKey || apiKeys.hfToken.trim());

  // KUN de 5 kreative arbeidsrommene i hovedmenyen i midten!
  const creativeTabs: Array<{
    id: MainTabId;
    label: string;
    short: string;
    badge?: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'studio', label: 'Skaperstudio', short: 'Studio', icon: Sparkles },
    { id: 'prompts', label: 'Promptbibliotek', short: 'Prompts', badge: 'PRO', icon: BookOpen },
    { id: 'interior', label: 'Interiør', short: 'Interiør', icon: Sofa },
    { id: 'linkedin', label: 'LinkedIn Studio', short: 'LinkedIn', icon: Briefcase },
    { id: 'darkroom', label: 'Mørkerom & Pensel', short: 'Mørkerom', icon: SlidersHorizontal },
    { id: 'video', label: 'Video', short: 'Video', icon: Film },
    {
      id: 'gallery',
      label: 'Galleri',
      short: 'Galleri',
      badge: generatedCount > 0 ? String(generatedCount) : undefined,
      icon: Compass,
    },
  ];

  const isGuideSection =
    activeTab === 'overview' || activeTab === 'guide' || activeTab === 'graph';
  const isSettingsSection = activeTab === 'economy';

  const [moreOpen, setMoreOpen] = useState(false);
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  const primaryIds: MainTabId[] = ['studio', 'interior', 'gallery', 'prompts'];
  const primaryTabs = primaryIds
    .map((id) => creativeTabs.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));
  const moreTabs = creativeTabs.filter((t) => !primaryIds.includes(t.id));
  const moreActive =
    moreTabs.some((t) => t.id === activeTab) ||
    isGuideSection ||
    isSettingsSection;

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpen(false);
        moreButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    sheetRef.current?.querySelector<HTMLElement>('button')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [moreOpen]);

  useEffect(() => {
    setMoreOpen(false);
  }, [activeTab]);

  const selectFromSheet = (tab: MainTabId) => {
    setMoreOpen(false);
    onSelectTab(tab);
  };

  const focusRing =
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400';

  return (
    <>
    <header className="sticky top-0 z-40 h-14 border-b border-white/[0.07] bg-[#090B11]/95 backdrop-blur-xl px-3 lg:px-5 flex items-center justify-between gap-2">
      {/* Venstre: Merkevare */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          onClick={() => onSelectTab('studio')}
          aria-label="ImageCreator – gå til Skaperstudio"
          className={`flex items-center gap-2 group text-left rounded-lg ${focusRing}`}
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 ring-1 ring-white/15">
            <Aperture className="w-4 h-4 text-white" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm tracking-tight text-zinc-100">
                ImageCreator
              </span>
              <span className="hidden sm:inline text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
                Studio
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* Midten: KUN kreative bilde- og videoarbeidsrom */}
      <nav aria-label="Hovedmeny" className="hidden lg:flex items-center gap-1 bg-[#0E111A] p-1 rounded-xl border border-white/[0.07] max-w-full">
        {creativeTabs.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${focusRing} ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
              }`}
            >
              <Icon
                aria-hidden="true"
                className={`w-3.5 h-3.5 ${
                  isActive ? 'text-white' : 'text-zinc-500'
                }`}
              />
              <span>{item.label}</span>
              {item.badge && (
                <span
                  className={`text-[11px] font-mono px-1.5 py-0.5 rounded ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-white/[0.06] text-zinc-400'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Høyre: System, Guide & Innstillinger/Nøkler – tydelig adskilt fra bildearbeidet */}
      <div className="flex items-center gap-1.5 shrink-0">
        {totalSpentNok > 0 && (
          <span className="lg:hidden font-mono text-[11px] text-emerald-300">
            {totalSpentNok.toFixed(2).replace('.', ',')} kr
          </span>
        )}
        {serverPinProtected && (
          <button
            onClick={() => onSelectTab('economy')}
            title={
              serverPinUnlocked
                ? 'Server-API er låst opp med PIN'
                : 'Server-API er beskyttet med PIN'
            }
            className={`hidden xl:flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-mono transition ${focusRing} ${
              serverPinUnlocked
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
          >
            {serverPinUnlocked ? (
              <Unlock className="w-3 h-3" />
            ) : (
              <Lock className="w-3 h-3" />
            )}
            <span>{serverPinUnlocked ? 'PIN OK' : 'PIN'}</span>
          </button>
        )}

        <button
          onClick={() => onSelectTab('overview')}
          title="Brukerveiledning, AI-modeller og teknisk arkitektur"
          aria-current={isGuideSection ? 'page' : undefined}
          className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition ${focusRing} ${
            isGuideSection
              ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
              : 'bg-[#111420] border-white/[0.07] text-zinc-300 hover:text-white hover:border-white/15'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5 text-indigo-400" aria-hidden="true" />
          <span>Guide</span>
        </button>

        <button
          onClick={() => onSelectTab('economy')}
          title="App-innstillinger, API-nøkler og kostnadsoversikt"
          aria-current={isSettingsSection ? 'page' : undefined}
          className={`hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition ${focusRing} ${
            isSettingsSection
              ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
              : 'bg-[#111420] border-white/[0.07] text-zinc-200 hover:border-white/20'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              hasProKey
                ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                : hasAnyKey
                  ? 'bg-teal-400'
                  : 'bg-zinc-500'
            }`}
          />
          <Settings className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
          <span>Innstillinger & Nøkler</span>
          {totalSpentNok > 0 && (
            <span className="hidden lg:inline font-mono text-[11px] text-emerald-300 pl-1 border-l border-white/10">
              {totalSpentNok.toFixed(2).replace('.', ',')} kr
            </span>
          )}
        </button>
      </div>
    </header>

      {/* Mobil: fast bunnmeny (under lg) */}
      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-50" role="presentation">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMoreOpen(false)}
            aria-hidden="true"
          />
          <div
            ref={sheetRef}
            id="mobile-more-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Flere sider"
            className="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-white/10 bg-[#0B0E16] px-3 pt-3 pb-[calc(4.5rem+env(safe-area-inset-bottom))] shadow-2xl"
          >
            <div className="flex items-center justify-between px-1 pb-2">
              <span className="text-sm font-semibold text-zinc-100">Flere sider</span>
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  moreButtonRef.current?.focus();
                }}
                aria-label="Lukk meny"
                className={`p-2 rounded-lg text-zinc-400 hover:text-white ${focusRing}`}
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-2">
              {[
                ...moreTabs.map((t) => ({ id: t.id, label: t.label, icon: t.icon, active: activeTab === t.id })),
                { id: 'overview' as MainTabId, label: 'Guide', icon: HelpCircle, active: isGuideSection },
                { id: 'economy' as MainTabId, label: 'Innstillinger & Nøkler', icon: Settings, active: isSettingsSection },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => selectFromSheet(t.id)}
                      aria-current={t.active ? 'page' : undefined}
                      className={`w-full flex items-center gap-2.5 rounded-xl border px-3 py-3 text-sm text-left ${focusRing} ${
                        t.active
                          ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
                          : 'bg-[#111420] border-white/[0.07] text-zinc-200'
                      }`}
                    >
                      <Icon className="w-4 h-4 text-indigo-300 shrink-0" aria-hidden="true" />
                      <span>{t.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      <nav
        aria-label="Hovednavigasjon (mobil)"
        className="lg:hidden fixed bottom-0 inset-x-0 z-[60] border-t border-white/[0.09] bg-[#090B11]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="flex items-stretch justify-around px-1">
          {primaryTabs.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <li key={item.id} className="flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative w-full flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${focusRing} ${
                    isActive ? 'text-white' : 'text-zinc-400'
                  }`}
                >
                  <span
                    className={`px-4 py-1 rounded-full ${isActive ? 'bg-indigo-600' : ''}`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="truncate max-w-full">{item.short}</span>
                  {item.id === 'gallery' && item.badge && (
                    <span className="absolute top-1 left-1/2 ml-2 min-w-[16px] h-4 px-1 rounded-full bg-indigo-500 text-white text-[11px] leading-4 text-center font-mono">
                      {item.badge}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
          <li className="flex-1 min-w-0">
            <button
              ref={moreButtonRef}
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              aria-controls="mobile-more-menu"
              aria-haspopup="dialog"
              className={`w-full flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${focusRing} ${
                moreActive ? 'text-white' : 'text-zinc-400'
              }`}
            >
              <span
                className={`px-4 py-1 rounded-full ${moreActive ? 'bg-indigo-600' : ''}`}
              >
                <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
              </span>
              <span>Mer</span>
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
};
