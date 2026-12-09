import React from 'react';
import { ArrowRight, BookOpen, Briefcase, Coins, Compass, Film, GitBranch, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { MainTabId } from '../../types/studio';

interface Props {
  onNavigateTab: (tab: MainTabId) => void;
}

/** Kart over alle fanene i toppmenyen. */
export const TabMap: React.FC<Props> = ({ onNavigateTab }) => {
  return (
    <div className="rounded-3xl bg-[#0B0E17] border border-white/[0.08] p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-white">
          Kart over alle fanene i toppmenyen – hvor finner jeg hva?
        </h3>
        <span className="text-[11px] font-mono text-zinc-400">
          Klikk på et kort for å åpne fanen
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            tab: 'studio' as MainTabId,
            icon: Sparkles,
            name: 'Skaperstudio',
            desc: 'Hovedarbeidsrommet for tekst-til-bilde, bildeopplasting, Norsk Prompt-Coach og AI-Regissør.',
          },
          {
            tab: 'linkedin' as MainTabId,
            icon: Briefcase,
            name: 'LinkedIn Studio',
            desc: 'Dedikert profilbilde- og bannergenerator med rund utsnittsramme, øyelinje og 6 bransjestiler.',
          },
          {
            tab: 'video' as MainTabId,
            icon: Film,
            name: 'Video',
            desc: 'Gjør ethvert bilde om til en 5 sekunders video med gratis HD kameramotor eller LTX / Kling AI.',
          },
          {
            tab: 'darkroom' as MainTabId,
            icon: SlidersHorizontal,
            name: 'Mørkerom & Pensel',
            desc: 'Fargegrading med film-LUTs, 4K oppskalering, lilla pensel-redigering (Inpaint) og bakgrunnsfjerner.',
          },
          {
            tab: 'gallery' as MainTabId,
            icon: Compass,
            name: 'Galleri',
            desc: 'Søkbart arkiv over alle bildene dine i IndexedDB + gjenbrukbare oppskrifter og JSON-backup.',
          },
          {
            tab: 'guide' as MainTabId,
            icon: BookOpen,
            name: 'Modellguide',
            desc: ' Komplett oppslagsverk over hvilke AI-modeller som er best på foto, tekst, portrett, sensur og pris.',
          },
          {
            tab: 'graph' as MainTabId,
            icon: GitBranch,
            name: 'Agenter',
            desc: 'Interaktiv innsikt i hvordan de 6 AI-agentene oversetter og forbedrer prompten din steg for steg.',
          },
          {
            tab: 'economy' as MainTabId,
            icon: Coins,
            name: 'Økonomi & Nøkler',
            desc: 'Forbruksteller i kroner, priskalkulator mot Midjourney/ChatGPT, valgfrie API-nøkler og PIN-kode.',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.tab}
              onClick={() => onNavigateTab(card.tab)}
              className="p-4 rounded-2xl bg-[#080A11] hover:bg-indigo-500/10 border border-white/[0.07] hover:border-indigo-400/40 text-left transition space-y-1.5 group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-2">
                  <Icon className="w-4 h-4 text-indigo-400" />
                  {card.name}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-indigo-300 transition" />
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                {card.desc}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
