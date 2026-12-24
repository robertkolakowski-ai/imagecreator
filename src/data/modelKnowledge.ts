import {
  AspectRatioId,
  GenreId,
  LensPresetId,
  LightingPresetId,
  SpecialistModelId,
} from '@agents/types';

export interface VideoGeneratorInfo {
  name: string;
  maker: string;
  specialty: string;
  audioSupport: string;
  censorship: string;
  tipFromImageCreator: string;
}

export const VIDEO_GENERATORS_2026: VideoGeneratorInfo[] = [
  {
    name: 'Kling 2.6 / Kling Pro',
    maker: 'Kuaishou (tilgjengelig via fal.ai)',
    specialty: 'Best på mennesker, ansiktsmimikk, lepper og naturlig kroppsbevegelse fra portrettbilder.',
    audioSupport: 'Ja – lydeffekter og tale',
    censorship: 'Moderat kommersiell',
    tipFromImageCreator:
      'Lag først et skarpt 16:9 eller 9:16 portrett/miljøbilde her i ImageCreator med FLUX, last det ned, og bruk det som «Start Frame» i Kling.',
  },
  {
    name: 'Google Veo 3',
    maker: 'Google DeepMind',
    specialty: 'Råest på kinematisk kameraføring, fysikk (vann, røyk, lys) og innebygd synkronisert lyd/dialog.',
    audioSupport: 'Ja – full kino-lyd & dialog',
    censorship: 'Streng',
    tipFromImageCreator:
      'Bruk 21:9 eller 16:9 format med «35mm Kino»-linse i ImageCreator som startbilde for ekte filmuttrykk.',
  },
  {
    name: 'Runway Gen-4',
    maker: 'RunwayML',
    specialty: 'Best på regikontroll, kamerabaner (Motion Brush / Camera Control) og konsistente karakterer.',
    audioSupport: 'Via Runway Audio / Act-One',
    censorship: 'Moderat',
    tipFromImageCreator:
      'Perfekt for reklamefilm og produktvideo basert på produktbilder generert i ImageCreator.',
  },
  {
    name: 'Wan 2.1 / HunyuanVideo',
    maker: 'Åpen kildekode (fal.ai / HuggingFace / Egen GPU)',
    specialty: 'Beste åpne (open-weight) videomodeller – kan kjøres rimelig via API eller helt privat uten sensur.',
    audioSupport: 'Tilleggsmodul',
    censorship: 'Åpen (ingen innebygd sensur på egen server)',
    tipFromImageCreator:
      'Rimeligste måte (~2–4 kr per videoklipp på fal.ai) å gjøre FLUX-bildene dine levende på.',
  },
];

export interface UseCasePreset {
  id: string;
  title: string;
  badge: string;
  recommendedModelName: string;
  whyThisModel: string;
  genre: GenreId;
  aspectRatio: AspectRatioId;
  lens: LensPresetId;
  lighting: LightingPresetId;
  specialistModel: SpecialistModelId;
  requiresUpload?: boolean;
  samplePromptNo: string;
}

export const USE_CASE_RECOMMENDATIONS: UseCasePreset[] = [
  {
    id: 'linkedin-edit-selfie',
    title: 'Tilpass eget bilde til LinkedIn / CV',
    badge: 'Beholder ansiktet ditt',
    recommendedModelName: 'FLUX.1 Kontext [Pro / Dev]',
    whyThisModel:
      'Vanlige bildemodeller finner opp et helt nytt menneske. FLUX Kontext låser dine ekte ansiktstrekk 100 %, men bytter antrekk til blazer/skjorte og rydder opp bakgrunn og lys!',
    genre: 'portrait',
    aspectRatio: '4:5',
    lens: '85mm-f1.4',
    lighting: 'nordic-overcast',
    specialistModel: 'flux_kontext_edit',
    requiresUpload: true,
    samplePromptNo:
      'Bytt antrekk til en skreddersydd marineblå blazer over en ren hvit skjorte, bytt bakgrunnen til et lyst moderne skandinavisk kontor med myk uskarphet, og gi flatterende naturlig portrettlys mens ansiktet og uttrykket beholdes helt uendret',
  },
  {
    id: 'linkedin-new-portrait',
    title: 'Nytt fotorealistisk portrett (fra tekst)',
    badge: 'Ekte hudtekstur',
    recommendedModelName: 'FLUX 1.1 Pro / Schnell (85mm f/1.4)',
    whyThisModel:
      'FLUX gjengir ekte hudporer, naturlige øyne og optisk uskarp bakgrunn (bokeh) uten det glatte «voksdukke»-preget mange eldre modeller gir.',
    genre: 'portrait',
    aspectRatio: '4:5',
    lens: '85mm-f1.4',
    lighting: 'nordic-overcast',
    specialistModel: 'flux_photoreal',
    samplePromptNo:
      'Profesjonelt redaksjonelt portrett av en smilende skandinavisk rådgiver i 30-årene i mørkeblå ullblazer, mykt naturlig vinduslys fra siden, lyst nordisk kontormiljø med varmt treverk svakt ute av fokus i bakgrunnen, skarp fokus på øynene',
  },
  {
    id: 'norway-landmark-photo',
    title: 'Norske steder, natur & arkitektur',
    badge: 'Geografisk presis',
    recommendedModelName: 'FLUX Pro + Norsk Landemerke-regi',
    whyThisModel:
      'Kombinerer vår norske arkitektur-oversetter (Operaen, Bryggen, Preikestolen m.fl.) med FLUX sin realistiske lysfysikk og 24mm/35mm optikk.',
    genre: 'photorealism',
    aspectRatio: '16:9',
    lens: '35mm-f2',
    lighting: 'blue-hour',
    specialistModel: 'flux_photoreal',
    samplePromptNo:
      'Ung dame i beige ullkåpe foran Operaen i Oslo i klar nordisk blåtime, våt hvit marmor etter regn som speiler varmt lys fra glassfasaden og Oslofjorden i bakgrunnen',
  },
  {
    id: 'logo-and-typography',
    title: 'Logo, skilt & plakat med eksakt tekst',
    badge: 'Rettstavet tekst',
    recommendedModelName: 'Ideogram 4.6 / Recraft V4.1',
    whyThisModel:
      'Spesialtrent på typografi, bokstavavstand (kerning) og ren vektorgrafikk. Sett alltid selve teksten i anførselstegn!',
    genre: 'design_logo',
    aspectRatio: '1:1',
    lens: 'auto',
    lighting: 'studio-softbox',
    specialistModel: 'ideogram_text',
    samplePromptNo:
      'Minimalistisk skandinavisk kaffebar-logo i varm kobber og dyp skifergrå med et enkelt fjell- og kaffebønne-symbol og teksten "FJORD KAFFE" i ren moderne typografi',
  },
  {
    id: 'ecommerce-product',
    title: 'Produkt- & matfoto til nettbutikk',
    badge: '100mm Makro',
    recommendedModelName: 'FLUX 1.1 Pro (100mm Makro)',
    whyThisModel:
      '100mm makro-optikk og tre-punkts studiolys gir sylskarpe etiketter, vanndråper, glassrefleksjoner og appetittvekkende teksturer.',
    genre: 'product',
    aspectRatio: '4:5',
    lens: '100mm-macro',
    lighting: 'studio-softbox',
    specialistModel: 'flux_photoreal',
    samplePromptNo:
      'Eksklusiv hudpleieflaske i frostet ravfarget glass med børstet messinglokk plassert på mørk våt norsk skiferstein, friske vanndråper på glasset og mykt varmt sidelys',
  },
  {
    id: 'video-startframe',
    title: 'Startbilde (Keyframe) for AI-Video',
    badge: 'Klar for Kling / Veo 3',
    recommendedModelName: 'FLUX Pro i 16:9 / 21:9 Kinoformat',
    whyThisModel:
      'Hemmeligheten bak proff AI-video er å aldri starte fra ren tekst i videomodellen – lag et sylskarpt 16:9 kino-bilde først, så unngår du flimring og rare ansikter!',
    genre: 'photorealism',
    aspectRatio: '16:9',
    lens: '35mm-f2',
    lighting: 'cinema-noir',
    specialistModel: 'flux_photoreal',
    samplePromptNo:
      'Filmatisk vidvinkelbilde av en vandrer i gul regnjakke på kanten av Preikestolen mens morgentåken letter over Lysefjorden, dramatisk sidelys gjennom skydekket',
  },
];
