import React from 'react';
import {
  Aperture,
  BookOpen,
  Briefcase,
  Coins,
  Compass,
  Film,
  GitBranch,
  Layers,
  Lock,
  SlidersHorizontal,
  Sparkles,
  Unlock,
} from 'lucide-react';
import { MainTabId, ProviderApiKeys } from '../types/studio';

interface TopNavProps {
  activeTab: MainTabId;
  onSelectTab: (tab: MainTabId) => void;
  totalSpentNok: number;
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

  const navItems: Array<{
    id: MainTabId;
    label: string;
    badge?: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'studio', label: 'Skaperstudio', icon: Sparkles },
    { id: 'overview', label: 'Slik fungerer alt', badge: 'Guide', icon: Layers },
    { id: 'linkedin', label: 'LinkedIn', badge: 'NY', icon: Briefcase },
    { id: 'video', label: 'Video', badge: 'NY', icon: Film },
    { id: 'darkroom', label: 'Mørkerom & Pensel', icon: SlidersHorizontal },
    { id: 'gallery', label: 'Galleri', badge: String(generatedCount), icon: Compass },
    { id: 'guide', label: 'Modeller', icon: BookOpen },
    { id: 'graph', label: 'Agenter', icon: GitBranch },
    { id: 'economy', label: 'Økonomi', icon: Coins },
  ];

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-white/[0.07] bg-[#090B11]/90 backdrop-blur-xl px-3 lg:px-5 flex items-center justify-between gap-2">
      {/* Merkevare */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          onClick={() => onSelectTab('studio')}
          className="flex items-center gap-2 group text-left focus:outline-none"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 ring-1 ring-white/15">
            <Aperture className="w-4 h-4 text-white" />
          </div>
          <div className="leading-tight hidden sm:block">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm tracking-tight text-zinc-100">
                ImageCreator
              </span>
              <span className="text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
                Pro
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* Hovednavigasjon */}
      <nav className="flex items-center gap-0.5 bg-[#0F121B] p-1 rounded-xl border border-white/[0.07] overflow-x-auto max-w-full">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-indigo-500/20 text-white shadow-sm ring-1 ring-indigo-400/35'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-300' : 'text-zinc-500'}`} />
              <span>{item.label}</span>
              {item.badge && (
                <span
                  className={`text-[9px] font-mono px-1.5 py-0.2 rounded ${
                    isActive
                      ? 'bg-indigo-500/30 text-indigo-200'
                      : 'bg-white/[0.05] text-zinc-500'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Sanntids Økonomi- & Sikkerhets-telemetri */}
      <div className="hidden xl:flex items-center gap-2 shrink-0">
        {serverPinProtected && (
          <button
            onClick={() => onSelectTab('economy')}
            title={
              serverPinUnlocked
                ? 'Server-API er låst opp med PIN'
                : 'Server-API er beskyttet med PIN (Gratismodus er åpen)'
            }
            className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-mono transition ${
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
            <span>{serverPinUnlocked ? 'PIN OK' : 'PIN-lås'}</span>
          </button>
        )}

        <button
          onClick={() => onSelectTab('economy')}
          className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#111420] border border-white/[0.07] hover:border-white/15 transition text-xs"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              hasProKey ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-indigo-400'
            }`}
          />
          <span className="text-zinc-400">
            {hasProKey ? 'Pro API' : 'Gratis Cloud'}
          </span>
          <span className="text-zinc-700">|</span>
          <span className="font-mono text-zinc-200">
            {totalSpentNok.toFixed(2).replace('.', ',')} kr
          </span>
        </button>
      </div>
    </header>
  );
};
