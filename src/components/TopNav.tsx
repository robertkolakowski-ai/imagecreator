import React from 'react';
import {
  Aperture,
  BookOpen,
  Briefcase,
  Compass,
  Film,
  HelpCircle,
  Lock,
  Settings,
  Sofa,
  SlidersHorizontal,
  Sparkles,
  Unlock,
} from 'lucide-react';
import { MainTabId, ProviderApiKeys } from '../types/studio';
import { MOBILE_TITLES } from './MobileNav';

interface TopNavProps {
  activeTab: MainTabId;
  onSelectTab: (tab: MainTabId) => void;
  totalSpentNok: number;
  generatedCount: number;
  apiKeys: ProviderApiKeys;
  serverPinProtected?: boolean;
  serverPinUnlocked?: boolean;
  account?: React.ReactNode;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  totalSpentNok,
  generatedCount,
  apiKeys,
  serverPinProtected = false,
  serverPinUnlocked = true,
  account,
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
    badge?: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'studio', label: 'Skaperstudio', icon: Sparkles },
    { id: 'prompts', label: 'Promptbibliotek', badge: 'PRO', icon: BookOpen },
    { id: 'interior', label: 'Interiør', icon: Sofa },
    { id: 'linkedin', label: 'LinkedIn Studio', icon: Briefcase },
    { id: 'darkroom', label: 'Mørkerom & Pensel', icon: SlidersHorizontal },
    { id: 'video', label: 'Video', icon: Film },
    {
      id: 'gallery',
      label: 'Galleri',
      badge: generatedCount > 0 ? String(generatedCount) : undefined,
      icon: Compass,
    },
  ];

  const isGuideSection =
    activeTab === 'overview' || activeTab === 'guide' || activeTab === 'graph';
  const isSettingsSection = activeTab === 'economy';

  return (
    <header className="sticky top-0 z-40 min-h-14 pt-[env(safe-area-inset-top)] border-b border-white/[0.07] bg-[#090B11]/95 backdrop-blur-xl px-3 lg:px-5 flex items-center justify-between gap-2">
      {/* Venstre: Merkevare */}
      <div className="flex items-center gap-2.5 shrink-0">
        <h1 className="lg:hidden pl-1 text-lg font-semibold tracking-tight">
          {MOBILE_TITLES[activeTab]}
        </h1>
        <button
          onClick={() => onSelectTab('studio')}
          className="hidden lg:flex items-center gap-2 group text-left focus:outline-none"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 ring-1 ring-white/15">
            <Aperture className="w-4 h-4 text-white" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm tracking-tight text-zinc-100">
                ImageCreator
              </span>
              <span className="text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
                Studio
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* Midten: KUN kreative bilde- og videoarbeidsrom */}
      <nav className="hidden lg:flex items-center gap-1 bg-[#0E111A] p-1 rounded-xl border border-white/[0.07] overflow-x-auto max-w-full">
        {creativeTabs.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 ${
                  isActive ? 'text-white' : 'text-zinc-500'
                }`}
              />
              <span>{item.label}</span>
              {item.badge && (
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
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
        {serverPinProtected && (
          <button
            onClick={() => onSelectTab('economy')}
            title={
              serverPinUnlocked
                ? 'Server-API er låst opp med PIN'
                : 'Server-API er beskyttet med PIN'
            }
            className={`hidden xl:flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-mono transition ${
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
          className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition ${
            isGuideSection
              ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
              : 'bg-[#111420] border-white/[0.07] text-zinc-300 hover:text-white hover:border-white/15'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
          <span className="hidden sm:inline">Guide</span>
        </button>

        <button
          onClick={() => onSelectTab('economy')}
          title="App-innstillinger, API-nøkler og kostnadsoversikt"
          className={`hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition ${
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
          <Settings className="w-3.5 h-3.5 text-zinc-400" />
          <span className="hidden sm:inline">Innstillinger & Nøkler</span>
          {totalSpentNok > 0 && (
            <span className="hidden lg:inline font-mono text-[11px] text-emerald-300 pl-1 border-l border-white/10">
              {totalSpentNok.toFixed(2).replace('.', ',')} kr
            </span>
          )}
        </button>
        {account}
      </div>
    </header>
  );
};
