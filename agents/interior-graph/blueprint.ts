import type { AgentGraphBlueprint } from '../types';

/** Produkt-/arbeidsgraf, ikke en kjørbar genereringspipeline. */
export const INTERIOR_BLUEPRINT: AgentGraphBlueprint = {
  id: 'interior-improvement-graph',
  title: 'Interiørgraf · fra rom til gjennomført prosjekt',
  subtitle:
    'En prioritert arbeidsgraf for seks forbedringsområder. Noder og porter er en plan, ikke kjørende agenter eller dokumentert kvalitet.',
  version: '1.0.0',
  nodes: [
    {
      id: 'quality_validation',
      order: 1,
      name: 'Kvalitet og forventninger',
      category: 'critic',
      role: 'Baseline, modellstøtte, pris og personvern',
      position: { x: 60, y: 145 },
      description:
        'Evaluer dagens bilde-til-bilde-flyt på ulike rom og modeller før nye funksjoner loves. Dokumenter kostnad, feil, geometri og brukervennlighet.',
      systemDirective:
        'Rapporter faktisk leverandør og pris når tilgjengelig. Ikke påstå at rom bevares, at bilder er målfast, eller at en modell støtter masker uten verifisert evidens.',
      inputs: ['Faste testrom og brukerønsker', 'Leverandørenes faktiske modellstøtte og priser'],
      outputs: [
        'Dokumentert baseline og modellmatrise',
        'Pris- og personverntekst',
        'Kvalitetskrav for senere arbeid',
      ],
    },
    {
      id: 'precise_editing',
      order: 2,
      name: 'Presis romredigering',
      category: 'synthesis',
      role: 'Marker område, bevar resten',
      position: { x: 330, y: 45 },
      description:
        'Undersøk og bygg områdemarkering og bevaringsvalg når en egnet redigeringsmodell er verifisert. Bruk eksisterende redigering som tydelig merket alternativ uten maske.',
      systemDirective:
        'Ikke send en maske til en leverandør som ikke støtter den. Varsle om kostnad og at bevaring ikke er garantert; unngå skjult fallback.',
      inputs: ['Baseline og modellmatrise', 'Rombilde, redigeringsønske og eventuell maske'],
      outputs: [
        'Verifisert redigeringsløp eller begrensningsmelding',
        'Test av bevaring utenfor markeringen',
      ],
    },
    {
      id: 'visual_style',
      order: 3,
      name: 'Visuell stil og materialer',
      category: 'creative',
      role: 'Bilder, paletter og egne kombinasjoner',
      position: { x: 330, y: 240 },
      description:
        'Lag en visuell stil-, farge- og materialvelger som kan kombineres med brukerens egne ønsker og eksisterende rombrief.',
      systemDirective:
        'Eksplisitte brukerønsker skal ha forrang. Vis valg som redigerbar brief; ikke lov eksakt fargegjengivelse.',
      inputs: ['Eksisterende rombrief', 'Kuraterte eksempler og tilgjengelighetskrav'],
      outputs: ['Tilgjengelige stil- og materialvalg', 'Redigerbar, konfliktfri brief'],
    },
    {
      id: 'comparison_variants',
      order: 4,
      name: 'Sammenligning og varianter',
      category: 'ui',
      role: 'Før/etter og videreutvikling',
      position: { x: 610, y: 45 },
      description:
        'Knytt original, flere genererte forslag og innstillinger til prosjektet; gjør det lett å sammenligne og fortsette fra en valgt variant.',
      systemDirective:
        'Behold originalen, vis hvilken variant som er valgt og tydeliggjør at en ny generering kan endre rommet.',
      inputs: ['Rombilde og verifisert redigeringsløp', 'Genererte resultater og innstillinger'],
      outputs: ['Før/etter-visning', 'Lagrede varianter og gjenbrukbar brief'],
    },
    {
      id: 'project_presentation',
      order: 5,
      name: 'Prosjekt og presentasjon',
      category: 'architecture',
      role: 'Samle, importer og presenter',
      position: { x: 610, y: 240 },
      description:
        'Utvid dagens lokale prosjekt med original, varianter, favoritter og notater, samt robust import og utskriftsvennlig presentasjon.',
      systemDirective:
        'Valider import og versjon; unngå tap av eksisterende lokale prosjekter. Deling skal være et eksplisitt valg.',
      inputs: ['Eksisterende lokale prosjekter', 'Stilvalg, original og varianter'],
      outputs: ['Bakoverkompatibelt prosjektformat', 'Import/eksport og presentasjon'],
    },
    {
      id: 'action_plan',
      order: 6,
      name: 'Fra inspirasjon til handling',
      category: 'analysis',
      role: 'Tiltak, produkter og budsjett',
      position: { x: 890, y: 145 },
      description:
        'Lag en redigerbar tiltaks- og handleliste basert på brukerens prosjekt, budsjett og egne produktlenker.',
      systemDirective:
        'Marker estimater som estimater. Ikke finn på priser, mål eller tilgjengelighet; be om kilder eller brukerinput og ikke send prosjektdata til nye tjenester uten samtykke.',
      inputs: [
        'Valgt prosjekt og brukerens budsjett',
        'Brukeroppgitte priser, mål og produktlenker',
      ],
      outputs: ['Prioritert redigerbar tiltaksplan', 'Handleliste med kilde og usikkerhet'],
    },
  ],
  edges: [
    { id: 'i1', from: 'quality_validation', to: 'precise_editing', label: 'Modellstøtte' },
    { id: 'i2', from: 'quality_validation', to: 'visual_style', label: 'Kvalitetskrav' },
    { id: 'i3', from: 'precise_editing', to: 'comparison_variants', label: 'Resultater' },
    { id: 'i4', from: 'visual_style', to: 'project_presentation', label: 'Brief og valg' },
    { id: 'i5', from: 'comparison_variants', to: 'project_presentation', label: 'Varianter' },
    { id: 'i6', from: 'project_presentation', to: 'action_plan', label: 'Valgt konsept' },
  ],
};

export interface InteriorWorkPackage {
  status: 'delvis' | 'planlagt';
  tasks: string[];
  acceptance: string[];
}

/** Status beskriver dagens kodebase, ikke resultat av en automatisk kontroll. */
export const INTERIOR_WORK_PACKAGES: Record<string, InteriorWorkPackage> = {
  quality_validation: {
    status: 'delvis',
    tasks: [
      'Kjør evalueringssettet i docs/interior-evaluation.md med tilgjengelige modeller.',
      'Kontroller pris, personvern og modellstøtte før generering.',
      'Test mobil, tastatur og skjermleser.',
    ],
    acceptance: [
      'Resultater og begrensninger er dokumentert per modell.',
      'Pris og leverandør fremgår før bruk; faktiske avvik vises etterpå.',
    ],
  },
  precise_editing: {
    status: 'delvis',
    tasks: [
      'Kartlegg maskestøtte og kostnad per leverandør.',
      'Implementer markering og adapter bare der maskering er støttet.',
      'Test dører, vinduer og bevaring utenfor markert område.',
    ],
    acceptance: [
      'Maskestøtte er dokumentert og testet med reelle bilder.',
      'Ustøttede modeller blokkeres eller tilbyr et uttrykkelig alternativ.',
    ],
  },
  visual_style: {
    status: 'delvis',
    tasks: [
      'Kurater visuelle stil- og materialprøver.',
      'Knytt kombinerbare farger og materialer til rombriefen.',
      'Sikre mobil- og tastaturbruk.',
    ],
    acceptance: [
      'Egne ønsker kan overstyre valgene uten skjulte instruksjoner.',
      'Bildene og valgene er forståelige uten farge alene.',
    ],
  },
  comparison_variants: {
    status: 'delvis',
    tasks: [
      'Knytt flere genereringer og innstillinger til hvert prosjekt.',
      'Vis original og valgt variant side om side eller med glider.',
      'Gjør det mulig å fortsette fra en variant.',
    ],
    acceptance: [
      'Original, flere varianter og brief overlever gjenåpning.',
      'Sammenligningen fungerer med tastatur og på mobil.',
    ],
  },
  project_presentation: {
    status: 'delvis',
    tasks: [
      'Utvid eksisterende prosjekt med varianter, favoritter og notater.',
      'Legg til validert import av eksporterte prosjekter.',
      'Lag utskriftsvennlig presentasjon.',
    ],
    acceptance: [
      'Eldre prosjekter kan åpnes uten datatap.',
      'Ugyldig import gir en tydelig feil uten å overskrive data.',
    ],
  },
  action_plan: {
    status: 'planlagt',
    tasks: [
      'Lag redigerbar tiltaksliste med prioritet og budsjett.',
      'Støtt brukerens egne produktlenker og prisangivelser.',
      'Merk usikre mål og priser.',
    ],
    acceptance: [
      'Ingen pris eller mål presenteres som verifisert uten kilde.',
      'Prosjektet kan lagres og eksporteres med listen.',
    ],
  },
};
