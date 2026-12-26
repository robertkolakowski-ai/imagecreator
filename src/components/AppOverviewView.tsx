import React, { useState } from 'react';
import {
  History,
  ArrowRight,
  BookOpen,
  Briefcase,
  Brush,
  Camera,
  CheckCircle2,
  Coins,
  Compass,
  Cpu,
  Database,
  Eye,
  Film,
  GitBranch,
  Layers,
  Lock,
  Maximize2,
  ScanEye,
  Scissors,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { DarkroomToolTab } from './DarkroomView';
import { MainTabId } from '../types/studio';

interface AppOverviewViewProps {
  onNavigateTab: (tab: MainTabId) => void;
  onOpenDarkroomTool: (tool: DarkroomToolTab) => void;
}

type TourChapterId = 'studio' | 'linkedin' | 'darkroom' | 'video' | 'agents';

interface CalloutStep {
  num: number;
  title: string;
  desc: string;
}

interface TourChapter {
  id: TourChapterId;
  badge: string;
  title: string;
  subtitle: string;
  costNote: string;
  ctaLabel: string;
  action: () => void;
  steps: CalloutStep[];
}

export const AppOverviewView: React.FC<AppOverviewViewProps> = ({
  onNavigateTab,
  onOpenDarkroomTool,
}) => {
  const [activePinByChapter, setActivePinByChapter] = useState<
    Record<TourChapterId, number>
  >({
    studio: 1,
    linkedin: 1,
    darkroom: 1,
    video: 1,
    agents: 1,
  });

  const [zoomedChapter, setZoomedChapter] = useState<TourChapterId | null>(null);

  const setPin = (chapter: TourChapterId, num: number) => {
    setActivePinByChapter((prev) => ({ ...prev, [chapter]: num }));
  };

  const chapters: TourChapter[] = [
    {
      id: 'studio',
      badge: '1 · Hovedrommet',
      title: 'Lag et nytt bilde – fra vanlig norsk setning til ferdig bilde',
      subtitle:
        'Her lager du helt nye bilder fra tekst eller redigerer egne bilder med full kontroll over kamera, linse og lys – uten at du trenger å kunne engelske faguttrykk.',
      costNote: '0,00 kr i gratismodus · 4–38 øre med Pro-nøkkel',
      ctaLabel: 'Åpne Lag et nytt bilde',
      action: () => onNavigateTab('studio'),
      steps: [
        {
          num: 1,
          title: 'Venstre kontrollpanel (Kamera, Sjanger & Bildeopplasting)',
          desc: 'Velg hvilken type bilde du vil lage (Fotorealisme, Portrett, Produkt, Kunst, 3D, Logo), velg bildeformat (f.eks. 16:9 bredformat eller 4:5 portrett) og optikk (f.eks. 85mm portrettlinse med uskarp bakgrunn). Du kan også laste opp et eget bilde her.',
        },
        {
          num: 2,
          title: 'Hovedlerretet med Før/Etter-sammenligning',
          desc: 'Midt på skjermen vises det ferdige bildet i full størrelse. Har du redigert et bilde eller lagt på fargeprofil, kan du dra skillelinjen frem og tilbake for å sammenligne Før og Etter.',
        },
        {
          num: 3,
          title: 'AI-Regissør & Hurtigknapper under bildet',
          desc: 'Ett klikk på «AI-Regissør» måler lysstyrke, kontrast, fargestikk og skarphet i bildet og gir deg 1-klikks automatisk forbedring. Herfra kan du også sende bildet rett til Pensel-redigering eller Video.',
        },
        {
          num: 4,
          title: 'Norsk Prompt-Coach nederst',
          desc: 'Skriv akkurat hva du ser for deg på helt vanlig norsk. Coachen gir deg en kvalitetsmåler (0–100) i sanntid og klikkbare forslag hvis du mangler f.eks. lyssetting eller bakgrunnsmiljø.',
        },
      ],
    },
    {
      id: 'linkedin',
      badge: '2 · Portrett & Karriere',
      title: 'Profilbilde – gjør en vanlig selfie om til et studiobilde',
      subtitle:
        'I stedet for å betale 400–500 kr hos utenlandske portrett-apper, laster du opp et mobilbilde tatt i dagslys. Motoren beholder ditt ekte ansikt og bytter kun antrekk, lys og bakgrunn.',
      costNote: '0,00 kr via ZeroGPU · ~42 øre via fal.ai FLUX Kontext',
      ctaLabel: 'Åpne Profilbilde',
      action: () => onNavigateTab('linkedin'),
      steps: [
        {
          num: 1,
          title: 'Last opp selfie med ansiktslås (FLUX.1 Kontext)',
          desc: 'Last opp et vanlig bilde av deg selv tatt ved et vindu. Spesialmodellen FLUX.1 Kontext låser øyne, ansiktsform og uttrykk slik at kollegaer kjenner deg igjen umiddelbart.',
        },
        {
          num: 2,
          title: 'Klær, bakgrunn og små detaljer',
          desc: 'Velg klær og bakgrunn, eller behold dem du har. Under «Flere valg» finner du detaljer som «Fjern gjenskinn i briller», «Litt varmere smil» eller «Åpen skjortekrage uten slips».',
        },
        {
          num: 3,
          title: 'Live LinkedIn-sirkel med Øyehøyde-guide (38 %)',
          desc: 'Se bildet direkte inne i en ekte rund LinkedIn-ramme mens du finjusterer Zoom og plassering. Den grønne stiplede linjen viser nøyaktig hvor øynene bør ligge for best blikkontakt.',
        },
        {
          num: 4,
          title: 'Matchende Toppbanner (1584×396) & ferdig PNG-eksport',
          desc: 'Generer et rolig bakgrunnsbanner komponert slik at profilsirkelen til venstre aldri dekker motivet, og last ned ferdig beskjærte filer klar til opplasting.',
        },
      ],
    },
    {
      id: 'darkroom',
      badge: '3 · Presisjons-retusj & Utklipp',
      title: 'Endre et bilde – beskriv, mal over, bytt bakgrunn eller juster lys',
      subtitle:
        'Når 95 % av et bilde er perfekt, men du bare vil fjerne én ting, bytte farge på en jakke eller klippe ut motivet til gjennomsiktig PNG, bruker du de fire fanene i Endre et bilde.',
      costNote: 'Fargegrading & 4K: 0,00 kr · Utklipp/Pensel: 0 kr – 42 øre',
      ctaLabel: 'Åpne Endre et bilde',
      action: () => onOpenDarkroomTool('inpaint'),
      steps: [
        {
          num: 1,
          title: 'Fire faner øverst på siden',
          desc: 'Velg «Beskriv», «Mal over», «Bakgrunn» eller «Lys og 4K». Det virker på alle bilder, også dine egne.',
        },
        {
          num: 2,
          title: 'Lilla Penselmaske med 100 % piksel-lås utenfor strøket',
          desc: 'Mal direkte over detaljen du vil endre. Etter at AI-en har tegnet det nye innholdet, smeltes det inn gjennom en myk 22px overgangsmaske slik at hver eneste piksel ellers i bildet forblir 100 % uendret.',
        },
        {
          num: 3,
          title: '1-Klikks Bakgrunnsfjerner (BiRefNet AI)',
          desc: 'Klipper ut personer, hårstrå og produkter med kirurgisk presisjon. Velg gjennomsiktig PNG (sjakkmønster), ren hvit nettbutikk-bakgrunn eller varmgrå/marineblå studiobakgrunn.',
        },
        {
          num: 4,
          title: 'Analog filmprofil (LUT) & 4K Master-oppskalering',
          desc: 'Gi bildet ekte Kodak Portra- eller Fuji-toner, finjuster optisk skarphet og eksporter oppskalert opptil 3840 px i PNG, JPG eller WebP.',
        },
      ],
    },
    {
      id: 'video',
      badge: '4 · Levende Film',
      title: 'Video – gjør ethvert bilde om til en 5 sekunders video',
      subtitle:
        'Bruk et bilde du nettopp har laget i studioet (eller last opp et eget) som startbilde, velg kamerabevegelse og lag en ferdig video på sekunder.',
      costNote: '0,00 kr med innebygd HD Kino-motor / ZeroGPU · 20 øre til 3,50 kr med fal.ai',
      ctaLabel: 'Åpne Video Studio',
      action: () => onNavigateTab('video'),
      steps: [
        {
          num: 1,
          title: '4 videomotorer – fra 0 kr uten kø til Kling 2.6 Pro',
          desc: 'Velg «Studio Kino-Kameramotor HD» for lynrask gratis video rett i nettleseren uten ventetid, gratis «LTX-Video AI», eller flaggskipet «Kling 2.6 Pro» for levende ansikter og bevegelse.',
        },
        {
          num: 2,
          title: 'Kamerabevegelser & nordiske partikkeleffekter',
          desc: 'Velg mellom Rolig zoom inn, Levende portrett, Sveip til siden, Løft oppover eller Zoom ut, og legg eventuelt til gyllent lysstøv, snø eller regn.',
        },
        {
          num: 3,
          title: 'Videospiller i loop & direkte nedlasting',
          desc: 'Se det ferdige klippet spilles av sømløst i høyre vindu og last det rett ned til PC eller mobil.',
        },
      ],
    },
    {
      id: 'agents',
      badge: '5 · Motoren under panseret',
      title: 'Slik jobber de 6 AI-agentene sammen på 0,2 sekunder',
      subtitle:
        'Grunnen til at korte norske setninger gir så realistiske bilder i denne appen, er at en kjede på 6 spesialiserte noder bearbeider bestillingen din før selve bildemotoren starter.',
      costNote: 'Alltid aktiv i bakgrunnen · 0,00 kr ekstra kostnad',
      ctaLabel: 'Utforsk Agent-grafen live',
      action: () => onNavigateTab('graph'),
      steps: [
        {
          num: 1,
          title: 'Steg 1–2: Norsk Språktolk & Norske Landemerker',
          desc: 'Oversetter norsk til presist engelsk studiospråk og kjenner igjen norske steder (som Operaen i Oslo, Trollstigen, Bryggen i Bergen og Preikestolen) med ekte arkitektur- og naturbeskrivelser.',
        },
        {
          num: 2,
          title: 'Steg 3: Virtuell Foto-Regissør (Kamera & Optikk)',
          desc: 'Legger automatisk på riktig kamerahus, brennvidde (f.eks. 85mm f/1.4 for portrett), naturlig hudtekstur og fysisk korrekt lyssetting.',
        },
        {
          num: 3,
          title: 'Steg 4: Master-Prompt & Kvalitetsfilter',
          desc: 'Setter sammen den komplette fagprompten og et negativt sikkerhetsfilter som hindrer plastikk-hud, feil hender og kunstige vannmerker.',
        },
        {
          num: 4,
          title: 'Steg 5–6: Smart Modell-Ruter & Feilsikker Fallback',
          desc: 'Velger automatisk FLUX Kontext ved bilderedigering, Ideogram 4.6 ved tekst/skilt, og FLUX Pro/Schnell ved foto. Hvis én gratisserver har full kø, bytter motoren automatisk til neste uten å krasje!',
        },
      ],
    },
  ];

  // Rendrer et sylskarpt, interaktivt annotert skjermbilde for valgt kapittel
  const renderAnnotatedScreen = (chapterId: TourChapterId, isModal = false) => {
    const activePin = activePinByChapter[chapterId];

    const PinBadge: React.FC<{
      n: number;
      className?: string;
    }> = ({ n, className = '' }) => {
      const isCurrent = activePin === n;
      return (
        <button
          type="button"
          onMouseEnter={() => setPin(chapterId, n)}
          onClick={(e) => {
            e.stopPropagation();
            setPin(chapterId, n);
          }}
          className={`w-6 h-6 rounded-full font-mono text-xs font-bold flex items-center justify-center transition-all shadow-lg z-20 ${
            isCurrent
              ? 'bg-indigo-500 text-white ring-4 ring-indigo-400/50 scale-110'
              : 'bg-zinc-900/95 text-indigo-200 border border-indigo-400/60 hover:scale-105'
          } ${className}`}
          title={`Klikk for å fremheve punkt ${n}`}
        >
          {n}
        </button>
      );
    };

    const ringClass = (n: number) =>
      activePin === n
        ? 'ring-2 ring-indigo-400 shadow-[0_0_24px_rgba(99,102,241,0.35)] bg-indigo-500/[0.06]'
        : 'border border-white/[0.08]';

    return (
      <div
        className={`rounded-2xl overflow-hidden bg-[#080A11] border border-white/15 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.9)] select-none ${
          isModal ? 'w-full' : ''
        }`}
      >
        {/* Programvindu-topplinje (ekte skjermbilde-ramme) */}
        <div className="h-8 px-3 bg-[#0E111B] border-b border-white/[0.08] flex items-center justify-between text-[10px]">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/75" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/75" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/75" />
            <span className="ml-2 font-mono text-zinc-400">
              ImageCreator Pro Studio ·{' '}
              {chapterId === 'studio'
                ? 'Lag et nytt bilde'
                : chapterId === 'linkedin'
                  ? 'Profilbilde'
                  : chapterId === 'darkroom'
                    ? 'Endre et bilde'
                    : chapterId === 'video'
                      ? 'Video Studio'
                      : '6-Noders AI-Arkitektur'}
            </span>
          </div>

          {!isModal && (
            <button
              type="button"
              onClick={() => setZoomedChapter(chapterId)}
              className="text-zinc-400 hover:text-white flex items-center gap-1 font-mono"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Forstørr</span>
            </button>
          )}
        </div>

        {/* === SKJERMBILDE 1: SKAPERSTUDIO === */}
        {chapterId === 'studio' && (
          <div className="p-3 grid grid-cols-12 gap-2.5 bg-[#07080C] text-[10px]">
            {/* ① Venstre kamerapanel */}
            <div
              onClick={() => setPin('studio', 1)}
              className={`col-span-12 sm:col-span-4 rounded-xl p-2.5 bg-[#0C0F18] space-y-2 relative cursor-pointer transition-all ${ringClass(
                1
              )}`}
            >
              <PinBadge n={1} className="absolute -top-2 -left-2" />
              <div className="text-[9px] font-mono uppercase text-indigo-300">
                Kamera & Sjanger
              </div>
              <div className="p-1.5 rounded-lg border border-dashed border-indigo-400/40 bg-indigo-500/10 text-indigo-200 flex items-center gap-1.5">
                <Camera className="w-3 h-3 shrink-0" />
                <span className="truncate">Last opp eget foto / selfie</span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <span className="px-1.5 py-1 rounded bg-indigo-500/25 border border-indigo-400/50 text-white font-medium">
                  • Fotorealisme
                </span>
                <span className="px-1.5 py-1 rounded bg-[#121624] text-zinc-400">
                  • Portrett
                </span>
                <span className="px-1.5 py-1 rounded bg-[#121624] text-zinc-400">
                  • Produkt
                </span>
                <span className="px-1.5 py-1 rounded bg-[#121624] text-zinc-400">
                  • Kunst / 3D
                </span>
              </div>
              <div className="flex justify-between text-[9px] font-mono text-zinc-400 pt-1 border-t border-white/5">
                <span>Format: 16:9 Kino</span>
                <span className="text-emerald-400">0,00 kr</span>
              </div>
            </div>

            {/* Høyre: ② Lerret + ③ AI-Regissør + ④ Prompt-Coach */}
            <div className="col-span-12 sm:col-span-8 space-y-2">
              {/* ② Hovedlerret */}
              <div
                onClick={() => setPin('studio', 2)}
                className={`relative rounded-xl overflow-hidden bg-black aspect-[16/9] cursor-pointer transition-all ${ringClass(
                  2
                )}`}
              >
                <PinBadge n={2} className="absolute top-2 left-2" />
                <img
                  src="/showcase/trollstigen-car.jpg"
                  alt="Lag et nytt bilde eksempelbilde fra Trollstigen"
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/75 border border-white/15 font-mono text-[9px] text-zinc-200">
                  1344×768 · 35mm f/1.8 · FLUX
                </div>
              </div>

              {/* ③ AI-Regissør & verktøylinje */}
              <div
                onClick={() => setPin('studio', 3)}
                className={`rounded-xl p-2 bg-[#0D121D] relative cursor-pointer transition-all ${ringClass(
                  3
                )}`}
              >
                <PinBadge n={3} className="absolute -top-2 -left-2" />
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono font-bold">
                      AI-Regissør 9.4/10
                    </span>
                    <span className="text-zinc-300 hidden md:inline">
                      Balansert eksponering & rik refleksjon i våt asfalt
                    </span>
                  </div>
                  <div className="flex items-center gap-1 font-medium">
                    <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-200">
                      Kontext
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-white/10 text-zinc-200">
                      Pensel / BG
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-200">
                      Lag Video
                    </span>
                  </div>
                </div>
              </div>

              {/* ④ Norsk Prompt-Coach */}
              <div
                onClick={() => setPin('studio', 4)}
                className={`rounded-xl p-2.5 bg-[#0C0F18] relative cursor-pointer transition-all ${ringClass(
                  4
                )}`}
              >
                <PinBadge n={4} className="absolute -top-2 -left-2" />
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[9px] font-mono text-emerald-300">
                    Prompt-Coach: 92/100 (Sterk beskrivelse)
                  </span>
                  <span className="text-[9px] text-indigo-300">
                    ✨ Forbedre automatisk
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 bg-[#07090F] rounded-lg px-2.5 py-1.5 border border-white/10">
                  <span className="text-zinc-200 truncate">
                    «Rød elektrisk sportsbil på Trollstigen i regnvær og dramatisk kveldslys»
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-indigo-600 text-white font-semibold shrink-0">
                    Skap bilde
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* === SKJERMBILDE 2: LINKEDIN STUDIO === */}
        {chapterId === 'linkedin' && (
          <div className="p-3 grid grid-cols-12 gap-2.5 bg-[#07080C] text-[10px]">
            <div className="col-span-12 sm:col-span-5 space-y-2">
              {/* ① Kildebilde */}
              <div
                onClick={() => setPin('linkedin', 1)}
                className={`rounded-xl p-2.5 bg-[#0D101A] relative cursor-pointer transition-all ${ringClass(
                  1
                )}`}
              >
                <PinBadge n={1} className="absolute -top-2 -left-2" />
                <div className="flex items-center gap-2.5">
                  <img
                    src="/showcase/nordic-portrait.jpg"
                    alt="Opplastet selfie"
                    className="w-11 h-11 rounded-lg object-cover border border-indigo-400/40"
                  />
                  <div>
                    <div className="font-semibold text-white">
                      Eget mobilfoto lastet opp
                    </div>
                    <div className="text-[9px] text-emerald-300">
                      ✓ Ansiktet ditt låses 100 % med FLUX Kontext
                    </div>
                  </div>
                </div>
              </div>

              {/* ② Bransjestil & Mikro-retusj */}
              <div
                onClick={() => setPin('linkedin', 2)}
                className={`rounded-xl p-2.5 bg-[#0D101A] space-y-1.5 relative cursor-pointer transition-all ${ringClass(
                  2
                )}`}
              >
                <PinBadge n={2} className="absolute -top-2 -left-2" />
                <div className="font-semibold text-zinc-200">
                  Bransjepakke & Finpuss
                </div>
                <div className="p-1.5 rounded-lg bg-indigo-500/20 border border-indigo-400/50 text-white font-medium">
                  ✓ Tech, AI & Produktleder (Marineblå blazer)
                </div>
                <div className="p-1.5 rounded-lg bg-[#090B11] text-zinc-400">
                  Toppleder, Finans & Jus
                </div>
                <div className="flex flex-wrap gap-1 pt-1">
                  <span className="px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-200">
                    ✓ Fjern brillerefleks
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-200">
                    ✓ Klarere blikk
                  </span>
                </div>
              </div>
            </div>

            {/* Høyre: LinkedIn-kort med ③ Sirkel & øyelinje + ④ Toppbanner */}
            <div className="col-span-12 sm:col-span-7 space-y-2">
              <div className="rounded-xl overflow-hidden bg-[#0E111A] border border-white/10">
                {/* ④ Toppbanner */}
                <div
                  onClick={() => setPin('linkedin', 4)}
                  className={`relative h-20 overflow-hidden cursor-pointer transition-all ${ringClass(
                    4
                  )}`}
                >
                  <PinBadge n={4} className="absolute top-2 right-2" />
                  <img
                    src="/showcase/nordic-architecture.jpg"
                    alt="LinkedIn toppbanner 1584x396"
                    className="w-full h-full object-cover opacity-80"
                  />
                  <span className="absolute bottom-1.5 right-2 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-mono text-zinc-200">
                    Toppbanner 1584×396 px
                  </span>
                </div>

                {/* ③ Rundt profilbilde med øyelinje */}
                <div className="px-4 pb-3 relative">
                  <div className="flex items-end justify-between -mt-10 mb-2">
                    <div
                      onClick={() => setPin('linkedin', 3)}
                      className={`relative w-20 h-20 rounded-full border-4 border-[#0E111A] overflow-hidden cursor-pointer transition-all ${ringClass(
                        3
                      )}`}
                    >
                      <PinBadge n={3} className="absolute top-0.5 left-0.5 scale-75" />
                      <img
                        src="/showcase/nordic-portrait.jpg"
                        alt="LinkedIn profilsirkel"
                        className="w-full h-full object-cover scale-110"
                      />
                      <div
                        className="absolute left-0 right-0 border-t border-dashed border-emerald-400"
                        style={{ top: '38%' }}
                      />
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold">
                      Last ned 800×800 PNG
                    </span>
                  </div>
                  <div className="font-bold text-white text-xs">
                    Kari Nordmann
                  </div>
                  <div className="text-[9px] text-zinc-400">
                    Produktleder · AI & Digitalisering · Oslo
                  </div>
                </div>
              </div>

              <div className="p-2 rounded-xl bg-[#0D101A] border border-white/5 flex items-center justify-between text-[9px] font-mono text-emerald-300">
                <span>Øyelinje på 38 % (Optimal blikkontakt)</span>
                <span>Zoom: 1.12x · Klar for LinkedIn</span>
              </div>
            </div>
          </div>
        )}

        {/* === SKJERMBILDE 3: MØRKEROM, PENSEL & BAKGRUNNSFJERNER === */}
        {chapterId === 'darkroom' && (
          <div className="p-3 space-y-2.5 bg-[#07080C] text-[10px]">
            {/* ① De 3 verktøyfanene øverst */}
            <div
              onClick={() => setPin('darkroom', 1)}
              className={`p-1.5 rounded-xl bg-[#0D101A] flex flex-wrap items-center justify-between gap-2 relative cursor-pointer transition-all ${ringClass(
                1
              )}`}
            >
              <PinBadge n={1} className="absolute -top-2 -left-2" />
              <div className="flex items-center gap-1">
                <span className="px-2.5 py-1 rounded-lg bg-[#141826] text-zinc-300">
                  🎨 Lys, Farge & 4K
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold">
                  🖌️ Pensel-Redigering
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#141826] text-zinc-300">
                  ✂️ Fjern Bakgrunn
                </span>
              </div>
              <span className="text-[9px] font-mono text-indigo-300 pr-2">
                Piksel-lås utenfor penselen: PÅ
              </span>
            </div>

            <div className="grid grid-cols-12 gap-2.5">
              {/* ② Pensel-Inpainting visning */}
              <div
                onClick={() => setPin('darkroom', 2)}
                className={`col-span-12 sm:col-span-5 rounded-xl overflow-hidden relative bg-black aspect-[4/3] cursor-pointer transition-all ${ringClass(
                  2
                )}`}
              >
                <PinBadge n={2} className="absolute top-2 left-2" />
                <img
                  src="/showcase/nordic-portrait.jpg"
                  alt="Pensel-redigering eksempel"
                  className="w-full h-full object-cover"
                />
                {/* Illustrert lilla penselstrøk over skulder/jakke */}
                <div
                  className="absolute bottom-3 left-1/4 right-1/4 h-14 rounded-full bg-violet-500/55 blur-[4px] border border-violet-300/70 flex items-center justify-center"
                >
                  <span className="text-[9px] font-mono font-semibold text-white drop-shadow">
                    Malt med pensel
                  </span>
                </div>
                <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/75 text-[8px] font-mono text-emerald-300">
                  Ansikt 100 % urørt
                </span>
              </div>

              {/* ③ 1-Klikks Bakgrunnsfjerner (Sjakkmønster + Utklipp) */}
              <div
                onClick={() => setPin('darkroom', 3)}
                className={`col-span-12 sm:col-span-4 rounded-xl overflow-hidden relative aspect-[4/3] p-2 flex flex-col justify-between cursor-pointer transition-all ${ringClass(
                  3
                )}`}
                style={{
                  background:
                    'repeating-conic-gradient(#1d2232 0% 25%, #0f121b 0% 50%) 50% / 16px 16px',
                }}
              >
                <PinBadge n={3} className="absolute top-2 left-2" />
                <div className="ml-auto px-1.5 py-0.5 rounded bg-black/80 text-[8px] font-mono text-indigo-200">
                  BiRefNet Utklippet PNG
                </div>
                <img
                  src="/showcase/luxury-product.jpg"
                  alt="Produkt utklipp"
                  className="w-24 h-24 mx-auto rounded-2xl object-cover shadow-2xl border border-white/20"
                />
                <div className="flex justify-center gap-1">
                  <span className="px-1.5 py-0.5 rounded bg-black/80 text-[8px] text-white border border-indigo-400">
                    Gjennomsiktig
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-white text-[8px] text-zinc-900 font-semibold">
                    Ren Hvit
                  </span>
                </div>
              </div>

              {/* ④ Film-LUTs & 4K oppskalering */}
              <div
                onClick={() => setPin('darkroom', 4)}
                className={`col-span-12 sm:col-span-3 rounded-xl p-2.5 bg-[#0D101A] flex flex-col justify-between relative cursor-pointer transition-all ${ringClass(
                  4
                )}`}
              >
                <PinBadge n={4} className="absolute -top-2 -left-2" />
                <div className="space-y-1.5">
                  <div className="font-semibold text-white">Farge & 4K Print</div>
                  <div className="p-1.5 rounded bg-indigo-500/20 border border-indigo-400/40 text-indigo-100 text-[9px]">
                    LUT: Kodak Portra 400
                  </div>
                  <div className="text-[9px] text-zinc-400 font-mono">
                    Eksponering: +8 · Skarphet: +24
                  </div>
                </div>
                <div className="mt-2 py-1.5 px-2 rounded-lg bg-gradient-to-r from-indigo-500 to-violet-600 text-white font-semibold text-center text-[9px]">
                  Last ned 4K (3840px)
                </div>
              </div>
            </div>
          </div>
        )}

        {/* === SKJERMBILDE 4: VIDEO STUDIO === */}
        {chapterId === 'video' && (
          <div className="p-3 grid grid-cols-12 gap-2.5 bg-[#07080C] text-[10px]">
            <div className="col-span-12 sm:col-span-5 space-y-2">
              {/* ① Videomotorer */}
              <div
                onClick={() => setPin('video', 1)}
                className={`rounded-xl p-2.5 bg-[#0D101A] space-y-1.5 relative cursor-pointer transition-all ${ringClass(
                  1
                )}`}
              >
                <PinBadge n={1} className="absolute -top-2 -left-2" />
                <div className="font-semibold text-white">1. Velg Videomotor</div>
                <div className="p-1.5 rounded-lg bg-indigo-500/20 border border-indigo-400/50 flex items-center justify-between">
                  <span className="text-white font-medium">Kino-Kameramotor HD</span>
                  <span className="text-[8px] font-mono bg-emerald-500/20 text-emerald-300 px-1.5 rounded">
                    0,00 kr
                  </span>
                </div>
                <div className="p-1.5 rounded-lg bg-[#090B11] flex items-center justify-between text-zinc-300">
                  <span>LTX-Video AI (ZeroGPU)</span>
                  <span className="text-[8px] font-mono text-emerald-300">0,00 kr</span>
                </div>
                <div className="p-1.5 rounded-lg bg-[#090B11] flex items-center justify-between text-zinc-300">
                  <span>Kling 2.6 Pro (Ansikt/Mennesker)</span>
                  <span className="text-[8px] font-mono text-indigo-300">~3,50 kr</span>
                </div>
              </div>

              {/* ② Kamerabane & Atmosfære */}
              <div
                onClick={() => setPin('video', 2)}
                className={`rounded-xl p-2.5 bg-[#0D101A] space-y-1.5 relative cursor-pointer transition-all ${ringClass(
                  2
                )}`}
              >
                <PinBadge n={2} className="absolute -top-2 -left-2" />
                <div className="font-semibold text-white">
                  2. Kamerabane & Atmosfære
                </div>
                <div className="text-[9px] text-indigo-200">
                  ✓ Rolig zoom inn · + Nordisk Snødrev
                </div>
              </div>
            </div>

            {/* ③ Videospiller */}
            <div
              onClick={() => setPin('video', 3)}
              className={`col-span-12 sm:col-span-7 rounded-xl overflow-hidden relative bg-black aspect-[16/10] cursor-pointer transition-all ${ringClass(
                3
              )}`}
            >
              <PinBadge n={3} className="absolute top-2 left-2" />
              <img
                src="/showcase/nordic-architecture.jpg"
                alt="5 sekunders HD Video"
                className="w-full h-full object-cover scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex flex-col justify-end p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-indigo-500 text-white flex items-center justify-center font-bold">
                      ▶
                    </span>
                    <div>
                      <div className="text-white font-semibold">
                        00:05 HD Loop · 30 fps
                      </div>
                      <div className="text-[9px] text-emerald-300 font-mono">
                        Klar til nedlasting (.mp4 / .webm)
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold">
                    Last ned video
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* === SKJERMBILDE 5: DE 6 AI-AGENTENE UNDER PANSERET === */}
        {chapterId === 'agents' && (
          <div className="p-4 bg-[#07080C] space-y-3 text-[10px]">
            <div className="text-[10px] font-mono text-zinc-400 flex items-center justify-between">
              <span>DIN NORSKE TEKST INN: «Portrett ved Operaen i Oslo i blåtime»</span>
              <span className="text-emerald-400">Behandlingstid: ~0,2 sek</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div
                onClick={() => setPin('agents', 1)}
                className={`rounded-xl p-3 bg-[#0D101A] space-y-1 relative cursor-pointer transition-all ${ringClass(
                  1
                )}`}
              >
                <PinBadge n={1} className="absolute -top-2 -left-2" />
                <div className="font-mono text-[9px] text-indigo-300">
                  NODE 1–2 · SPRÅK & STED
                </div>
                <div className="font-semibold text-white">Norsk Stedsnavn-tolk</div>
                <p className="text-[9px] text-zinc-400 leading-relaxed">
                  Oversetter norsk og vet at «Operaen i Oslo» har hvit skrå Carrara-marmor og glass ved vannkanten i Bjørvika.
                </p>
              </div>

              <div
                onClick={() => setPin('agents', 2)}
                className={`rounded-xl p-3 bg-[#0D101A] space-y-1 relative cursor-pointer transition-all ${ringClass(
                  2
                )}`}
              >
                <PinBadge n={2} className="absolute -top-2 -left-2" />
                <div className="font-mono text-[9px] text-indigo-300">
                  NODE 3 · FOTO-REGISSØR
                </div>
                <div className="font-semibold text-white">Optikk & Lysfysikk</div>
                <p className="text-[9px] text-zinc-400 leading-relaxed">
                  Velger 85mm f/1.4 portrettobjektiv, kremet bakgrunnsuskarphet, ekte hudporer og arktisk blåtime-lys.
                </p>
              </div>

              <div
                onClick={() => setPin('agents', 3)}
                className={`rounded-xl p-3 bg-[#0D101A] space-y-1 relative cursor-pointer transition-all ${ringClass(
                  3
                )}`}
              >
                <PinBadge n={3} className="absolute -top-2 -left-2" />
                <div className="font-mono text-[9px] text-indigo-300">
                  NODE 4 · KVALITETSVAKT
                </div>
                <div className="font-semibold text-white">Anti-AI Sikkerhetsfilter</div>
                <p className="text-[9px] text-zinc-400 leading-relaxed">
                  Blokkerer voks-aktig plastikkhud, feil på hender/fingre, rare artefakter og uønskede vannmerker.
                </p>
              </div>

              <div
                onClick={() => setPin('agents', 4)}
                className={`rounded-xl p-3 bg-[#0D101A] space-y-1 relative cursor-pointer transition-all ${ringClass(
                  4
                )}`}
              >
                <PinBadge n={4} className="absolute -top-2 -left-2" />
                <div className="font-mono text-[9px] text-emerald-300">
                  NODE 5–6 · MODELL-RUTER
                </div>
                <div className="font-semibold text-white">Riktig AI-motor hver gang</div>
                <p className="text-[9px] text-zinc-400 leading-relaxed">
                  Ruter automatisk til FLUX Pro/Schnell (foto), FLUX Kontext (eget bilde) eller Ideogram 4.6 (tekst/plakat).
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 space-y-12">
      {/* === 1. HERO: HVA ER APPEN OG HVA KAN DEN GJØRE? === */}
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
                how: 'Skriv på norsk',
                onClick: () => onNavigateTab('studio'),
              },
              {
                icon: Briefcase,
                title: 'Lage proft LinkedIn-bilde',
                how: 'Last opp selfie i Profilbilde',
                onClick: () => onNavigateTab('linkedin'),
              },
              {
                icon: Brush,
                title: 'Endre én detalj med pensel',
                how: 'Mal over området i Endre',
                onClick: () => onOpenDarkroomTool('inpaint'),
              },
              {
                icon: Scissors,
                title: 'Fjerne bakgrunn (PNG)',
                how: 'Velg Bakgrunn i Endre',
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
                      <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-indigo-300 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-0.5">{goal.how}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* === 2. STEG-FOR-STEG OMVISNING MED INTERAKTIVE SKJERMBILDER === */}
      <section className="space-y-8">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Slik fungerer verktøyene – skjermbilder med enkle 1-2-3 forklaringer
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400">
            Tips: Pek eller klikk på tallene <span className="font-mono text-indigo-300">(1, 2, 3, 4)</span> for å lyse opp akkurat den delen av skjermbildet!
          </p>
        </div>

        <div className="space-y-10">
          {chapters.map((ch, idx) => {
            const activePin = activePinByChapter[ch.id];
            const even = idx % 2 === 1;
            return (
              <div
                key={ch.id}
                className="rounded-3xl bg-[#0B0E17] border border-white/[0.08] p-5 lg:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
              >
                {/* Skjermbilde-kolonne */}
                <div
                  className={`lg:col-span-7 ${
                    even ? 'lg:order-2' : 'lg:order-1'
                  }`}
                >
                  {renderAnnotatedScreen(ch.id)}
                </div>

                {/* Enkel forklaring-kolonne */}
                <div
                  className={`lg:col-span-5 space-y-4 ${
                    even ? 'lg:order-1' : 'lg:order-2'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300">
                      {ch.badge}
                    </span>
                    <span className="text-[11px] font-mono text-emerald-400">
                      {ch.costNote}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-white leading-snug">
                      {ch.title}
                    </h3>
                    <p className="text-xs text-zinc-300 mt-1.5 leading-relaxed">
                      {ch.subtitle}
                    </p>
                  </div>

                  {/* Nummererte punkter som kobles mot tallene i skjermbildet */}
                  <div className="space-y-2">
                    {ch.steps.map((st) => {
                      const selected = activePin === st.num;
                      return (
                        <button
                          key={st.num}
                          type="button"
                          onMouseEnter={() => setPin(ch.id, st.num)}
                          onClick={() => setPin(ch.id, st.num)}
                          className={`w-full text-left p-2.5 rounded-xl border transition flex items-start gap-2.5 ${
                            selected
                              ? 'bg-indigo-500/15 border-indigo-400/50'
                              : 'bg-[#080A11] border-white/[0.06] hover:border-white/15'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-full font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                              selected
                                ? 'bg-indigo-500 text-white'
                                : 'bg-white/10 text-zinc-300'
                            }`}
                          >
                            {st.num}
                          </span>
                          <div>
                            <div className="text-xs font-semibold text-white">
                              {st.title}
                            </div>
                            <p className="text-[11px] text-zinc-400 leading-relaxed mt-0.5">
                              {st.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={ch.action}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 transition"
                  >
                    <span>{ch.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* === 3. SLIK ER HELE PROGRAMMET BYGGET OPP (ARKITEKTUR, LAGRING, ØKONOMI & SIKKERHET) === */}
      <section className="space-y-6">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Hvordan hele programmet er lagt opp under panseret
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400">
            En ryddig oversikt over sidene i appen, hvor bildene dine lagres, hvordan prismodellen fungerer og hvordan nøklene dine beskyttes.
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
              offentlig galleri. Under «Meg» kan du ta{' '}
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
              Pro-modeller (som FLUX 1.1 Pro, Ideogram 4.6 eller Kling 2.6 Pro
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
              Er du innlogget, lagres nøklene dine kryptert på kontoen din. Uten
              konto blir de liggende på din egen enhet. Legger du nøkler på Vercel-serveren, kan du sette en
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
              <div className="font-mono text-[10px] text-indigo-300 uppercase">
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
              <div className="font-mono text-[10px] text-violet-300 uppercase">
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
              <div className="font-mono text-[10px] text-emerald-300 uppercase">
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
                  <span>Pro (øre): fal.ai FLUX Pro, Ideogram 4.6 & Kling 2.6 Video</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Vision AI: Gemini 2.0 Flash / GPT-4o-mini bildekritikk</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Komplett kart over alle sidene */}
        <div className="rounded-3xl bg-[#0B0E17] border border-white/[0.08] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">
              Kart over appen – hvor finner jeg hva?
            </h3>
            <span className="text-[11px] font-mono text-zinc-400">
              Trykk på et kort for å åpne siden
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                tab: 'studio' as MainTabId,
                icon: Sparkles,
                name: 'Lag et nytt bilde',
                desc: 'Beskriv et bilde, legg til et eget bilde eller finn en idé. Modell, stil og format ligger under «Flere valg».',
              },
              {
                tab: 'linkedin' as MainTabId,
                icon: Briefcase,
                name: 'Profilbilde',
                desc: 'Velg klær og bakgrunn. Utsnitt i sirkel og toppbanner til LinkedIn ligger under bildet.',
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
                name: 'Endre et bilde',
                desc: 'Beskriv endringen, mal over et område, bytt bakgrunn eller juster lys, farge og størrelse.',
              },
              {
                tab: 'restore' as MainTabId,
                icon: History,
                name: 'Restaurer et gammelt bilde',
                desc: 'Rett opp, fjern gjenskinn og flekker gratis. Reparer eller fargelegg med AI når du vil.',
              },
              {
                tab: 'gallery' as MainTabId,
                icon: Compass,
                name: 'Bilder',
                desc: 'Alle bildene dine, med søk og favoritter. Sikkerhetskopi ligger under «Meg».',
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
                name: 'Nøkler og kode',
                desc: 'Egne nøkler og kode. Forbruk og priskalkulator har en egen side under «Meg».',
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
      </section>

      {/* === FULLSKJERMS-MODAL HVIS BRUKEREN KLIKKER «FORSTØRR» PÅ ET SKJERMBILDE === */}
      {zoomedChapter && (
        <div
          onClick={() => setZoomedChapter(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md p-4 sm:p-8 flex items-center justify-center overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-5xl w-full space-y-3"
          >
            <div className="flex items-center justify-between text-white">
              <span className="text-sm font-semibold">
                Forstørret skjermbilde – klikk på tallene (1–4) for detaljer
              </span>
              <button
                onClick={() => setZoomedChapter(null)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs flex items-center gap-1.5"
              >
                <X className="w-4 h-4" />
                <span>Lukk</span>
              </button>
            </div>
            {renderAnnotatedScreen(zoomedChapter, true)}
          </div>
        </div>
      )}
    </div>
  );
};
