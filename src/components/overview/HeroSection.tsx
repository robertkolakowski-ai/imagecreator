import React from 'react';
import { ArrowRight, Briefcase, Brush, Film, Layers, Scissors, Sparkles } from 'lucide-react';
import type { DarkroomToolTab } from '../DarkroomView';
import type { MainTabId } from '../../types/studio';

interface Props {
  onNavigateTab: (tab: MainTabId) => void;
  onOpenDarkroomTool: (tool: DarkroomToolTab) => void;
}

/** 1. Hva er appen og hva kan den gjøre? + hurtigstart. */
export const HeroSection: React.FC<Props> = ({ onNavigateTab, onOpenDarkroomTool }) => {
  return (
    <section className="rounded-3xl bg-gradient-to-br from-[#101424] via-[#0B0E18] to-[#131024] border border-white/10 p-6 lg:p-10 shadow-2xl space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/35 text-indigo-200 text-xs font-medium flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5" />
          Komplett Visuell Guide & Systemoversikt
        </span>
        <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-mono">
          0,00 kr ut-av-boksen · Ingen abonnementer
        </span>
      </div>

      <div className="max-w-3xl space-y-3">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
          Alt du kan skape i ImageCreator Pro Studio – enkelt forklart
        </h1>
        <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
          Tenk på dette programmet som{' '}
          <strong className="text-white font-semibold">
            fire profesjonelle studioer samlet på ett sted
          </strong>
          : et <strong className="text-indigo-200">AI-fotostudio</strong> som
          forstår norsk, et eget{' '}
          <strong className="text-indigo-200">LinkedIn-portrettstudio</strong>,
          et{' '}
          <strong className="text-indigo-200">
            retusjerings- og utklippsverksted med pensel
          </strong>
          , og et <strong className="text-indigo-200">videostudio</strong>. Alt
          kjører rett i nettleseren din uten månedsabonnement.
        </p>
      </div>

      {/* Hurtigstart: «Hva vil du lage akkurat nå?» */}
      <div className="pt-2 space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Hva har du lyst til å gjøre? Klikk på målet ditt for å gå rett til riktig verktøy:
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {[
            {
              icon: Sparkles,
              title: 'Lage nytt bilde fra tekst',
              how: 'Skriv på norsk i Skaperstudioet',
              onClick: () => onNavigateTab('studio'),
            },
            {
              icon: Briefcase,
              title: 'Lage proft LinkedIn-bilde',
              how: 'Last opp selfie i LinkedIn Studio',
              onClick: () => onNavigateTab('linkedin'),
            },
            {
              icon: Brush,
              title: 'Endre én detalj med pensel',
              how: 'Mal over området i Mørkerommet',
              onClick: () => onOpenDarkroomTool('inpaint'),
            },
            {
              icon: Scissors,
              title: 'Fjerne bakgrunn (PNG)',
              how: '1 klikk med BiRefNet i Mørkerom',
              onClick: () => onOpenDarkroomTool('cutout'),
            },
            {
              icon: Film,
              title: 'Lage 5 sekunders video',
              how: 'Velg bilde og kamerabane i Video',
              onClick: () => onNavigateTab('video'),
            },
          ].map((goal) => {
            const Icon = goal.icon;
            return (
              <button
                key={goal.title}
                onClick={goal.onClick}
                className="p-3.5 rounded-2xl bg-[#090B12]/90 hover:bg-indigo-500/15 border border-white/[0.08] hover:border-indigo-400/50 text-left transition group flex flex-col justify-between gap-2"
              >
                <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-400/25 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-indigo-300" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white flex items-center justify-between gap-1">
                    <span>{goal.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-indigo-300 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-0.5">{goal.how}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
