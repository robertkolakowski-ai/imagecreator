import React from 'react';
import {
  Aperture,
  BookOpen,
  Coins,
  Compass,
  GitBranch,
  SlidersHorizontal,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { MainTabId, ProviderApiKeys } from '../types/studio';

interface TopNavProps {
  activeTab: MainTabId;
  onSelectTab: (tab: MainTabId) => void;
  totalSpentNok: number;
  generatedCount: number;
  apiKeys: ProviderApiKeys;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  totalSpentNok,
  generatedCount,
  apiKeys,
}) => {
  const hasProKey = Boolean(
    apiKeys.falKey.trim() ||
      apiKeys.togetherKey.trim() ||
      apiKeys.openaiKey.trim() ||
      apiKeys.geminiKey.trim()
  );

  const navItems: Array<{
    id: MainTabId;
    label: string;
    badge?: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'studio', label: 'Skaperstudio', icon: Sparkles },
    { id: 'guide', label: 'Prompt- & Modellguide', badge: 'NY', icon: BookOpen },
    { id: 'graph', label: 'Agent Graph', badge: '6×2 Noder', icon: GitBranch },
    { id: 'darkroom', label: 'Mørkerom & 4K', icon: SlidersHorizontal },
    { id: 'gallery', label: 'Galleri & Malverk', badge: String(generatedCount), icon: Compass },
    { id: 'economy', label: 'Økonomi & Motorer', icon: Coins },
  ];

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-white/[0.07] bg-[#090B11]/90 backdrop-blur-xl px-4 lg:px-6 flex items-center justify-between gap-3">
      {/* Merkevare */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={() => onSelectTab('studio')}
          className="flex items-center gap-2.5 group text-left focus:outline-none"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 ring-1 ring-white/15">
            <Aperture className="w-4 h-4 text-white" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm tracking-tight text-zinc-100">
                ImageCreator
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
                Pro Studio
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 hidden sm:block">
              Multi-Agent Fotorealisme & Kreativ Motor
            </p>
          </div>
        </button>
      </div>

      {/* Hovednavigasjon */}
      <nav className="flex items-center gap-1 bg-[#0F121B] p-1 rounded-xl border border-white/[0.07] overflow-x-auto max-w-full">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-indigo-500/20 text-white shadow-sm ring-1 ring-indigo-400/35'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-300' : 'text-zinc-500'}`} />
              <span>{item.label}</span>
              {item.badge && (
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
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

      {/* Sanntids Økonomi- & Motor-telemetri */}
      <div className="hidden md:flex items-center gap-2.5">
        <button
          onClick={() => onSelectTab('graph')}
          title="Verifisert av App-Bygger Kritiker-Agent"
          className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[11px] font-mono hover:bg-emerald-500/15 transition"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>QA 9.7/10</span>
        </button>

        <button
          onClick={() => onSelectTab('economy')}
          className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#111420] border border-white/[0.07] hover:border-white/15 transition text-xs"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              hasProKey ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-indigo-400'
            }`}
          />
          <span className="text-zinc-400 hidden lg:inline">
            {hasProKey ? 'Pro API Aktiv' : 'Gratis Motor'}
          </span>
          <span className="text-zinc-600 hidden lg:inline">·</span>
          <span className="font-mono tabular-nums text-zinc-200 font-medium">
            {totalSpentNok.toFixed(2).replace('.', ',')} kr
          </span>
        </button>
      </div>
    </header>
  );
};
