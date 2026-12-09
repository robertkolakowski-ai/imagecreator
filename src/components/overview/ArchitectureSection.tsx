import React from 'react';
import { CheckCircle2, Cpu, Database, ShieldCheck, Zap } from 'lucide-react';
import type { MainTabId } from '../../types/studio';
import { TabMap } from './TabMap';

interface Props {
  onNavigateTab: (tab: MainTabId) => void;
}

/** 3. Hvordan programmet er bygget opp: pilarer, systemskisse og faneoversikt. */
export const ArchitectureSection: React.FC<Props> = ({ onNavigateTab }) => {
  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl sm:text-2xl font-bold text-white">
          Hvordan hele programmet er lagt opp under panseret
        </h2>
        <p className="text-xs sm:text-sm text-zinc-400">
          En ryddig oversikt over fanene i toppmenyen, hvor bildene dine lagres, hvordan prismodellen fungerer og hvordan nøklene dine beskyttes.
        </p>
      </div>

        {/* 4 arkitektur-pilarer forklart enkelt */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-[#0C0F19] border border-white/[0.08] p-5 space-y-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center">
              <Cpu className="w-4 h-4 text-indigo-300" />
            </div>
            <h3 className="text-sm font-bold text-white">
              1. Dobbel kjøremotor (Server + Nettleser)
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Backend kjører som lynraske isolerte funksjoner på Vercel (
              <code className="text-indigo-300">api/*.js</code>). Hvis en gratis
              sky-tjeneste har kø på serveren, kobler nettleseren seg automatisk
              direkte til Hugging Face ZeroGPU slik at du alltid får levert bilde
              eller utklipp.
            </p>
          </div>

          <div className="rounded-2xl bg-[#0C0F19] border border-white/[0.08] p-5 space-y-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center">
              <Database className="w-4 h-4 text-emerald-300" />
            </div>
            <h3 className="text-sm font-bold text-white">
              2. Privat høykapasitets-lagring (IndexedDB)
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Alle bildene du genererer lagres i full oppløsning direkte i
              nettleserens egen database (
              <code className="text-emerald-300">IndexedDB</code>) på din maskin
              – uten trang 5 MB grense og uten at bildene dine havner i et
              offentlig galleri. I «Galleri» kan du ta{' '}
              <code className="text-emerald-300">.json</code>-sikkerhetskopi når
              du vil.
            </p>
          </div>

          <div className="rounded-2xl bg-[#0C0F19] border border-white/[0.08] p-5 space-y-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
              <Zap className="w-4 h-4 text-amber-300" />
            </div>
            <h3 className="text-sm font-bold text-white">
              3. Gratis ut-av-boksen + Øre-priser (BYOK)
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Du betaler{' '}
              <strong className="text-white">0 kr i faste månedsutgifter</strong>
              . Gratismodusen er alltid åpen. Vil du koble til{' '}
              <code className="text-amber-200">fal.ai</code> for raskere
              Pro-modeller (som FLUX 1.1 Pro, Ideogram V3 eller Kling 2.6 Pro
              video), betaler du kun noen øre akkurat når du trykker på knappen.
            </p>
          </div>

          <div className="rounded-2xl bg-[#0C0F19] border border-white/[0.08] p-5 space-y-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-sky-300" />
            </div>
            <h3 className="text-sm font-bold text-white">
              4. PIN-lås på offentlig nettadresse
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Legger du inn egne API-nøkler i nettleseren, blir de kun liggende på
              din egen enhet. Legger du nøkler på Vercel-serveren, kan du sette en
              personlig PIN-kode (
              <code className="text-sky-300">STUDIO_ACCESS_CODE</code>) slik at
              ingen andre kan bruke kredittene dine.
            </p>
          </div>
        </div>


        {/* Visuelt Systemdiagram: Fra din skjerm til ferdig bilde */}
        <div className="rounded-3xl bg-[#0B0E17] border border-white/[0.08] p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-white">
              Visuell systemskisse – hvordan delene i programkoden snakker sammen
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Hele applikasjonen er delt inn i tre ryddige lag som gjør den både rask, privat og feilsikker:
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
            <div className="rounded-2xl bg-[#080A11] border border-indigo-400/25 p-4 space-y-2">
              <div className="font-mono text-[11px] text-indigo-300 uppercase">
                LAG 1 · DIN NETTLESER (src/)
              </div>
              <div className="font-bold text-white text-sm">
                Brukergrensesnitt, Canvas & Lokal Database
              </div>
              <ul className="space-y-1 text-[11px] text-zinc-400">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>Norsk Prompt-Coach & optisk piksel-analyse i sanntid</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>22px fjærmasket pensel-sammensmelting & 4K oppskalering</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>30fps HD Kino-videomotor & IndexedDB høykapasitets-arkiv</span>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl bg-[#080A11] border border-violet-400/25 p-4 space-y-2">
              <div className="font-mono text-[11px] text-violet-300 uppercase">
                LAG 2 · AGENT-HJERNE & API (agents/ + api/)
              </div>
              <div className="font-bold text-white text-sm">
                6-Noders Multi-Agent Graf & 7 Serverless API-er
              </div>
              <ul className="space-y-1 text-[11px] text-zinc-400">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                  <span>Norsk → Engelsk fagoversettelse + norske landemerker</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                  <span>Isolerte ESM-funksjoner for bilde, utklipp, video og kritikk</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                  <span>STUDIO_ACCESS_CODE PIN-sjekk beskytter server-nøkler</span>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl bg-[#080A11] border border-emerald-400/25 p-4 space-y-2">
              <div className="font-mono text-[11px] text-emerald-300 uppercase">
                LAG 3 · SKY- & AI-MOTORER (Gratis + Pro)
              </div>
              <div className="font-bold text-white text-sm">
                Automatisk fallback-kjede uten nedetid
              </div>
              <ul className="space-y-1 text-[11px] text-zinc-400">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Gratis (0 kr): FLUX Schnell, Kontext, BiRefNet & LTX ZeroGPU</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Pro (øre): fal.ai FLUX Pro, Ideogram V3 & Kling 2.6 Video</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Vision AI: Gemini 2.0 Flash / GPT-4o-mini bildekritikk</span>
                </li>
              </ul>
            </div>
          </div>
        </div>


        <TabMap onNavigateTab={onNavigateTab} />
      </section>
  );
};
