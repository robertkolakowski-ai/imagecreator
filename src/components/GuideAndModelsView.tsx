import React, { useState } from 'react';
import {
  AspectRatioId,
  GenreId,
  LensPresetId,
  LightingPresetId,
  SpecialistModelId,
} from '@agents/types';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Camera,
  CheckCircle2,
  Cpu,
  Film,
  Layers,
  Lightbulb,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Wand2,
} from 'lucide-react';
import {
  AI_GENERATORS_2026,
  USE_CASE_RECOMMENDATIONS,
  UseCasePreset,
  VIDEO_GENERATORS_2026,
} from '../data/modelKnowledge';
import { LINKEDIN_QUICK_PRESETS } from '../services/promptCoach';

interface GuideAndModelsViewProps {
  onApplySetupToStudio: (setup: {
    prompt: string;
    genre: GenreId;
    aspectRatio: AspectRatioId;
    lens: LensPresetId;
    lighting: LightingPresetId;
    specialistModel: SpecialistModelId;
    openUploadHint?: boolean;
  }) => void;
}

type SubSectionId = 'models' | 'linkedin' | 'censorship_video' | 'prompt_school';

function ScoreDots({ score }: { score: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={`w-2 h-2 rounded-full ${n <= score ? 'bg-indigo-400' : 'bg-white/10'}`}
        />
      ))}
    </div>
  );
}

export const GuideAndModelsView: React.FC<GuideAndModelsViewProps> = ({ onApplySetupToStudio }) => {
  const [section, setSection] = useState<SubSectionId>('models');

  const handleUsePreset = (preset: UseCasePreset) => {
    onApplySetupToStudio({
      prompt: preset.samplePromptNo,
      genre: preset.genre,
      aspectRatio: preset.aspectRatio,
      lens: preset.lens,
      lighting: preset.lighting,
      specialistModel: preset.specialistModel,
      openUploadHint: preset.requiresUpload,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-6">
      {/* Toppbanner */}
      <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#101423] via-[#0D101B] to-[#090B12] p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Kunnskapsbase & Studio-Veileder (2026)</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
            Velg riktig AI-modell – og skriv prompts som treffer på første forsøk
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Ulike bildegeneratorer er trent for helt ulike oppgaver: én modell er suveren på å
            tilpasse ditt eget ansikt til LinkedIn, en annen staver tekst feilfritt på logoer, og
            noen har langt strengere sensur enn andre. Klikk på enhver oppskrift under for å sende
            oppsettet rett til Skaperstudioet!
          </p>
        </div>

        {/* Underfaner */}
        <div className="flex flex-wrap gap-1.5 bg-[#090B11] p-1.5 rounded-xl border border-white/[0.07] shrink-0">
          {[
            { id: 'models', label: 'Modellvalg & Styrker', icon: Cpu },
            { id: 'linkedin', label: 'Portrett, LinkedIn & Redigering', icon: UserCheck },
            { id: 'censorship_video', label: 'Sensur & AI-Video', icon: Film },
            { id: 'prompt_school', label: 'Prompt-skolen', icon: Wand2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSection(tab.id as SubSectionId)}
                aria-pressed={active}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                  active
                    ? 'bg-indigo-500/25 text-white ring-1 ring-indigo-400/40'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 text-indigo-300" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* DEL 1: MODELLVALG & KOMPLETT SAMMENLIGNING */}
      {section === 'models' && (
        <div className="space-y-8">
          {/* Oppgavevelger: Hva skal du lage? */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">
                  1. Hva slags bilde skal du lage? (Klikk for ferdig oppsett)
                </h2>
                <p className="text-xs text-zinc-400">
                  Valg av motiv avgjør både hvilken modell, linse og bildeformat som gir best
                  resultat.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {USE_CASE_RECOMMENDATIONS.map((uc) => (
                <div
                  key={uc.id}
                  className="rounded-2xl bg-[#0E111A] border border-white/[0.08] hover:border-indigo-400/40 p-4 flex flex-col justify-between gap-3 transition"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
                        {uc.badge}
                      </span>
                      <span className="text-[11px] font-mono text-emerald-400">
                        {uc.aspectRatio} · {uc.lens}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-100">{uc.title}</h3>
                    <p className="text-xs text-indigo-200/90 font-medium">
                      Vinner-modell: {uc.recommendedModelName}
                    </p>
                    <p className="text-xs text-zinc-400 leading-relaxed">{uc.whyThisModel}</p>
                  </div>

                  <button
                    onClick={() => handleUsePreset(uc)}
                    className="w-full py-2 px-3 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/35 text-xs font-medium text-indigo-100 flex items-center justify-between transition"
                  >
                    <span>Åpne oppsett i Skaperstudio</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Detaljert sammenligning av bildegeneratorene */}
          <section className="space-y-3">
            <div>
              <h2 className="text-base font-semibold text-white">
                2. De viktigste AI-bildegeneratorene sammenlignet (2026)
              </h2>
              <p className="text-xs text-zinc-400">
                Ærlig oversikt over styrker, svakheter, pris, moderering og hvordan du bruker dem
                her i appen.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {AI_GENERATORS_2026.map((gen) => (
                <div
                  key={gen.id}
                  className="rounded-2xl bg-[#0E111A] border border-white/[0.08] p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-white">{gen.name}</h3>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                          {gen.categoryBadge}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Utvikler: {gen.maker} · {gen.priceInfo} · {gen.speedInfo}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-zinc-300 leading-relaxed">{gen.tagline}</p>

                  {/* Score-rad */}
                  <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-[#090B11] border border-white/[0.05] text-[11px]">
                    <div className="space-y-1">
                      <span className="text-zinc-400 block">Portrett & Hud</span>
                      <ScoreDots score={gen.portraitScore} />
                    </div>
                    <div className="space-y-1">
                      <span className="text-zinc-400 block">Bilderedigering</span>
                      <ScoreDots score={gen.editingScore} />
                    </div>
                    <div className="space-y-1">
                      <span className="text-zinc-400 block">Tekst & Logo</span>
                      <ScoreDots score={gen.textLogoScore} />
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <span className="text-zinc-400 font-medium block">Best til:</span>
                    <ul className="space-y-1 text-zinc-300">
                      {gen.bestFor.map((b) => (
                        <li key={b} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`px-2 py-0.5 rounded font-mono ${
                        gen.censorshipLevel === 'Streng'
                          ? 'bg-amber-500/15 text-amber-300'
                          : gen.censorshipLevel === 'Åpen (Open-Weight)'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-indigo-500/15 text-indigo-300'
                      }`}
                    >
                      Sensur: {gen.censorshipLevel}
                    </span>
                    <span className="text-zinc-400">{gen.howToUseInApp}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* DEL 2: PORTRETT, LINKEDIN & BILDEREDIGERING */}
      {section === 'linkedin' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#0E111A] border border-indigo-500/30 p-5 space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300">
                <Briefcase className="w-4 h-4" />
                <span>Metode 1: Tilpass eget bilde / selfie til LinkedIn (Anbefalt!)</span>
              </div>
              <h3 className="text-base font-semibold text-white">
                Bruk FLUX.1 Kontext for å beholde ditt ekte ansikt 100 %
              </h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Den vanligste feilen folk gjør når de vil lage LinkedIn-bilde med AI, er å bruke en
                vanlig tekst-til-bilde-generator – den lager en <em>fremmed person</em> som bare
                ligner litt. Med <strong>FLUX.1 Kontext</strong> (innebygd i ImageCreator både
                gratis via ZeroGPU og i Pro-utgave på fal.ai) laster du opp en helt vanlig
                mobilselﬁe med godt dagslys, og skriver kun hva som skal endres:
              </p>
              <ul className="text-xs text-zinc-300 space-y-1.5">
                <li>
                  • <strong>Klær:</strong> «Bytt t-skjorte til marineblå blazer og hvit skjorte»
                </li>
                <li>
                  • <strong>Bakgrunn:</strong> «Bytt bakgrunn til et lyst skandinavisk kontor ute av
                  fokus»
                </li>
                <li>
                  • <strong>Identitetslås:</strong> Skriv alltid{' '}
                  <em>«behold personens ansikt og uttrykk uendret»</em>!
                </li>
              </ul>
            </div>

            <div className="rounded-2xl bg-[#0E111A] border border-white/[0.08] p-5 space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <Camera className="w-4 h-4" />
                <span>Metode 2: Generer helt nye portretter uten «AI-plastikk»</span>
              </div>
              <h3 className="text-base font-semibold text-white">
                4 grep som skiller et ekte portrett fra et kunstig AI-ansikt
              </h3>
              <ul className="text-xs text-zinc-300 space-y-2 leading-relaxed">
                <li>
                  <strong>1. Velg 85mm f/1.4 linse (aldri vidvinkel på ansikt):</strong> Vidvinkel
                  (24mm) gir stor nese og forvrengte ansiktstrekk. 85mm gir naturlige proporsjoner
                  og kremet uskarp bakgrunn.
                </li>
                <li>
                  <strong>2. Velg «Nordisk dagslys» fremfor hardt lys:</strong> Mykt vinduslys fra
                  siden gir naturlig glød i øynene (catchlights) uten harde skygger under øynene.
                </li>
                <li>
                  <strong>3. Bruk formatet 4:5 eller 1:1:</strong> I bredformat (16:9) blir personen
                  ofte stående langt unna. 4:5 tvinger kameraet til et ekte halvnært
                  portrettutsnitt.
                </li>
                <li>
                  <strong>4. Unngå ord som «perfekt/feilfri hud»:</strong> Det får AI-en til å lage
                  voksdukke-hud. Vår Portrett-modus legger automatisk inn{' '}
                  <em>ekte hudporer og naturlig tekstur</em>.
                </li>
              </ul>
            </div>
          </div>

          {/* Ferdige 1-klikks LinkedIn-oppskrifter */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-white">
              Ferdige 1-klikks LinkedIn- & Portrett-oppskrifter
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {LINKEDIN_QUICK_PRESETS.map((lp) => (
                <div
                  key={lp.id}
                  className="rounded-2xl bg-[#0E111A] border border-white/[0.08] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-white">{lp.label}</span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300">
                        {lp.mode === 'edit_uploaded' ? 'Eget foto (Kontext)' : 'Fra tekst'}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">{lp.description}</p>
                    <p className="text-[11px] text-zinc-300 bg-[#090B11] p-2.5 rounded-xl border border-white/[0.05] italic">
                      «{lp.promptNo}»
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      onApplySetupToStudio({
                        prompt: lp.promptNo,
                        genre: 'portrait',
                        aspectRatio: lp.aspectRatio,
                        lens: lp.lens,
                        lighting: lp.lighting,
                        specialistModel:
                          lp.mode === 'edit_uploaded' ? 'flux_kontext_edit' : 'flux_photoreal',
                        openUploadHint: lp.mode === 'edit_uploaded',
                      })
                    }
                    className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center justify-center gap-2 transition"
                  >
                    <span>
                      {lp.mode === 'edit_uploaded'
                        ? 'Åpne i Studio og last opp ditt foto →'
                        : 'Prøv dette portrettet i Studio →'}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* DEL 3: SENSUR, PERSONVERN & AI-VIDEO */}
      {section === 'censorship_video' && (
        <div className="space-y-6">
          {/* Sensur & moderering */}
          <div className="rounded-2xl bg-[#0E111A] border border-white/[0.08] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-400" />
              <h2 className="text-base font-semibold text-white">
                Er modellene sensurert? Slik fungerer filtrene i praksis
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[#090B11] border border-amber-500/25 space-y-2">
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                  1. Strengt sensurert
                </span>
                <h3 className="text-sm font-semibold text-white">
                  OpenAI (GPT Image / DALL·E) & Google Imagen
                </h3>
                <p className="text-zinc-400 leading-relaxed">
                  Har tunge automatiske filtre både på tekst-prompten og bildet etterpå. Blokkerer
                  ofte kjente personer, politikere, beskyttede merkevarer, dramatisk
                  filmaction/våpen, kunstnerisk akt, og nekter ofte å redigere opplastede bilder av
                  ekte ansikter.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#090B11] border border-indigo-500/25 space-y-2">
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300">
                  2. Balansert & Justerbar (Anbefalt)
                </span>
                <h3 className="text-sm font-semibold text-white">
                  fal.ai (FLUX Pro, FLUX Kontext, Ideogram, Recraft)
                </h3>
                <p className="text-zinc-400 leading-relaxed">
                  Tillater profesjonell bilderedigering av ditt eget ansikt (LinkedIn),
                  mote/badetøy, dramatiske filmscener, spenningskunst og kreativ frihet uten
                  overivrige falske alarmer (vi har satt{' '}
                  <code className="text-indigo-300">safety_tolerance: 4</code> som standard),
                  samtidig som ulovlig innhold stoppes.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#090B11] border border-emerald-500/25 space-y-2">
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                  3. Åpne vekter (Ingen innebygd sensur)
                </span>
                <h3 className="text-sm font-semibold text-white">
                  FLUX.1 [schnell]/[dev] & SDXL på egen server/GPU
                </h3>
                <p className="text-zinc-400 leading-relaxed">
                  Selve modellvektene til Black Forest Labs (FLUX Schnell/Dev) og SDXL er åpne og
                  har ingen politisk eller kunstnerisk sensur innebygd. Kjører du dem på egen
                  GPU/VPS har du 100 % privat kontroll og null sky-lagring av bildene dine.
                </p>
              </div>
            </div>
          </div>

          {/* AI-Video */}
          <div className="rounded-2xl bg-[#0E111A] border border-white/[0.08] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Film className="w-5 h-5 text-indigo-400" />
              <div>
                <h2 className="text-base font-semibold text-white">
                  Kan de lage video? Slik fungerer Bilde → Video arbeidsflyten
                </h2>
                <p className="text-xs text-zinc-400">
                  Proff-trikset i 2026: Lag alltid et sylskarpt stillbilde her i ImageCreator først,
                  og send bildet som «Start-Frame» til en videomodell!
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {VIDEO_GENERATORS_2026.map((vid) => (
                <div
                  key={vid.name}
                  className="p-4 rounded-xl bg-[#090B11] border border-white/[0.06] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">{vid.name}</h3>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/[0.06] text-zinc-300">
                      Lyd: {vid.audioSupport}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    {vid.maker} · Moderering: {vid.censorship}
                  </p>
                  <p className="text-xs text-zinc-300 leading-relaxed">{vid.specialty}</p>
                  <p className="text-[11px] text-indigo-300/90 pt-1 border-t border-white/[0.05]">
                    💡 {vid.tipFromImageCreator}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* DEL 4: PROMPT-SKOLEN */}
      {section === 'prompt_school' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#0E111A] border border-white/[0.08] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-amber-400" />
              <h2 className="text-base font-semibold text-white">
                Den gylne 5-leddsformelen for knallgode bilder
              </h2>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Moderne modeller som FLUX forstår naturlige setninger mye bedre enn løse stikkord med
              komma. Setter du sammen disse 5 leddene i naturlig rekkefølge, får du dramatisk bedre
              bilder med én gang:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
              {[
                {
                  nr: '1. Hovedmotiv',
                  ex: 'Ung skandinavisk kvinne',
                  desc: 'Alltid først i setningen!',
                },
                {
                  nr: '2. Detalj & Handling',
                  ex: 'i beige ullkåpe med et varmt smil',
                  desc: 'Klær, farge, blikk eller tekstur',
                },
                {
                  nr: '3. Sted & Bakgrunn',
                  ex: 'foran Operaen i Oslo ved fjorden',
                  desc: 'Konkret miljø skaper dybde',
                },
                {
                  nr: '4. Lys & Vær',
                  ex: 'i klar blåtime med våte speilinger',
                  desc: 'Viktigste grep for fotofølelse!',
                },
                {
                  nr: '5. Utsnitt & Fokus',
                  ex: 'halvnært portrett med uskarp bakgrunn',
                  desc: 'Styrer avstand til kamera',
                },
              ].map((step) => (
                <div
                  key={step.nr}
                  className="p-3 rounded-xl bg-[#090B11] border border-indigo-500/20 space-y-1"
                >
                  <span className="text-[11px] font-mono text-indigo-300 block">{step.nr}</span>
                  <p className="font-medium text-white">«{step.ex}»</p>
                  <p className="text-[11px] text-zinc-400">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Svak vs Mester eksempler */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[
              {
                category: 'Portrett & Mennesker',
                weak: 'Dame i Oslo',
                strong:
                  'Ung skandinavisk kvinne i beige ullkåpe foran Operaen i Oslo, naturlig avslappet smil, klar nordisk blåtime med varm glød fra glassfasaden som speiles i våt hvit marmor, halvnært redaksjonelt portrett med kremet uskarp bakgrunn',
                genre: 'portrait' as GenreId,
                aspect: '4:5' as AspectRatioId,
                lens: '85mm-f1.4' as LensPresetId,
                lighting: 'blue-hour' as LightingPresetId,
              },
              {
                category: 'Produkt & Matfoto',
                weak: 'En kaffekopp og bolle',
                strong:
                  'Nybakt norsk kanelbolle med grovt perlesukker på et håndlaget steintøyfat ved siden av en dampende keramikk-kaffekopp på et rustikt eikebord, mykt gyllent morgenlys gjennom et kafévindu, detaljert nærbilde med 100mm makro',
                genre: 'product' as GenreId,
                aspect: '4:5' as AspectRatioId,
                lens: '100mm-macro' as LensPresetId,
                lighting: 'golden-hour' as LightingPresetId,
              },
            ].map((item) => (
              <div
                key={item.category}
                className="rounded-2xl bg-[#0E111A] border border-white/[0.08] p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-indigo-300 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" />
                    {item.category}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-rose-950/30 border border-rose-500/20 text-xs">
                  <span className="text-rose-300 font-mono text-[11px] uppercase block">
                    Svak prompt (for vag – AI må gjette alt):
                  </span>
                  <span className="text-zinc-300">«{item.weak}»</span>
                </div>
                <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-500/25 text-xs space-y-1">
                  <span className="text-emerald-300 font-mono text-[11px] uppercase block">
                    Mester-prompt (tydelig motiv, lys, miljø og utsnitt):
                  </span>
                  <p className="text-zinc-100 leading-relaxed">«{item.strong}»</p>
                </div>
                <button
                  onClick={() =>
                    onApplySetupToStudio({
                      prompt: item.strong,
                      genre: item.genre,
                      aspectRatio: item.aspect,
                      lens: item.lens,
                      lighting: item.lighting,
                      specialistModel: 'flux_photoreal',
                    })
                  }
                  className="w-full py-2 px-3 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/35 text-xs font-medium text-indigo-100 flex items-center justify-center gap-2 transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Prøv denne mester-prompten i Skaperstudio →</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
