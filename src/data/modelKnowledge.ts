import {
  AspectRatioId,
  GenreId,
  LensPresetId,
  LightingPresetId,
  SpecialistModelId,
} from '@agents/types';

export interface AiGeneratorKnowledgeItem {
  id: string;
  specialistId: SpecialistModelId;
  name: string;
  maker: string;
  tagline: string;
  categoryBadge: string;
  priceInfo: string;
  speedInfo: string;
  bestFor: string[];
  weaknesses: string[];
  portraitScore: 1 | 2 | 3 | 4 | 5;
  editingScore: 1 | 2 | 3 | 4 | 5;
  textLogoScore: 1 | 2 | 3 | 4 | 5;
  censorshipLevel: 'Streng' | 'Balansert / Justerbar' | 'Åpen (Open-Weight)';
  censorshipNote: string;
  videoCapability: string;
  builtIntoApp: boolean;
  howToUseInApp: string;
}

export const AI_GENERATORS_2026: AiGeneratorKnowledgeItem[] = [
  {
    id: 'flux-pro',
    specialistId: 'flux_photoreal',
    name: 'FLUX 1.1 Pro / FLUX 2 Pro',
    maker: 'Black Forest Labs',
    tagline: 'Referansestandarden for ekte fotorealisme, hudtekstur og nordisk lys',
    categoryBadge: 'Best på Foto & Portrett',
    priceInfo: '~38–42 øre / bilde (Pay-as-you-go)',
    speedInfo: '3–5 sek',
    bestFor: [
      'Naturlige portretter og LinkedIn-bilder uten «glatt AI-plastikk» i huden',
      'Norsk natur, arkitektur, interiør og ekte kamerafysikk (Leica/Hasselblad-uttrykk)',
      'Produkt- og matfoto med troverdige refleksjoner i glass, tre, ull og metall',
    ],
    weaknesses: [
      'Lager ikke skalerbar SVG-vektor (bruk Recraft til rene vektorfiler)',
      'For å redigere et eksisterende bilde uten å miste ansiktet bør du velge søstermodellen FLUX Kontext',
    ],
    portraitScore: 5,
    editingScore: 3,
    textLogoScore: 4,
    censorshipLevel: 'Balansert / Justerbar',
    censorshipNote:
      'Via fal.ai har den justerbar safety_tolerance. Tillater redaksjonell mote, dramatisk filmkunst og ekte portretter uten unødvendige avvisninger, men stopper ulovlig/skadelig innhold.',
    videoCapability:
      'Lager skarpe stillbilder som er ideelle som startbilde (Start-Frame) i Kling, Runway Gen-4 og Veo 3. Nyere FLUX 3 støtter også multimodal video.',
    builtIntoApp: true,
    howToUseInApp:
      'Velg Studio HD / Master 4K med FAL_KEY (eller kjør gratis-utgaven FLUX.1 [schnell] rett ut av boksen).',
  },
  {
    id: 'flux-kontext',
    specialistId: 'flux_kontext_edit',
    name: 'FLUX.1 Kontext [Pro & Dev]',
    maker: 'Black Forest Labs',
    tagline: 'Suveren nr. 1 på bilderedigering og tilpasning av egne LinkedIn-portretter',
    categoryBadge: 'Best på Bilderedigering & LinkedIn',
    priceInfo: '0 kr (Gratis Dev) / ~42 øre (Pro)',
    speedInfo: '6–12 sek',
    bestFor: [
      'Tilpasse din egen selfie til et profesjonelt LinkedIn-/CV-portrett mens ansiktet ditt beholdes likt',
      'Bytte antrekk (f.eks. fra hettegenser til marineblå blazer og skjorte)',
      'Rydde opp rotete bakgrunn til et lyst skandinavisk kontor eller fotostudio',
      'Endre vær, årstid, farger eller tekst på skilt i et bilde du allerede har laget',
    ],
    weaknesses: [
      'Skapt for å endre et bilde du laster opp – skal du skape noe helt fra bunnen uten bilde, bruk vanlig FLUX Pro/Schnell',
    ],
    portraitScore: 5,
    editingScore: 5,
    textLogoScore: 4,
    censorshipLevel: 'Balansert / Justerbar',
    censorshipNote:
      'Godtar opplasting av ekte ansiktsbilder av deg selv for profesjonell retusjering og kles-/bakgrunnsbytte (i motsetning til strengere tjenester som ofte blokkerer ekte ansikter).',
    videoCapability:
      'Perfekt til å lage konsistente nøkkelbilder av nøyaktig samme karakter i ulike scener før videogenerering.',
    builtIntoApp: true,
    howToUseInApp:
      'Last opp et bilde i Skaperstudio (eller klikk «Rediger dette bildet» under et generert bilde) – da bytter appen automatisk til FLUX.1 Kontext!',
  },
  {
    id: 'flux-schnell',
    specialistId: 'auto',
    name: 'FLUX.1 [schnell]',
    maker: 'Black Forest Labs (Åpne vekter)',
    tagline: 'Lynrask gratismotor og utkastmodell (kun 4 diffusjonssteg)',
    categoryBadge: 'Best på Gratis & Raske Utkast',
    priceInfo: '0 kr (Gratis) / ~4 øre på fal.ai',
    speedInfo: '1–4 sek',
    bestFor: [
      'Teste idéer, utsnitt, lyssetting og komposisjon gratis før du låser Seed og oppgraderer til HD',
      'Overraskende høy fotokvalitet til å være en gratis 4-stegs modell',
      'Hverdagsbilder, natur, konsepter og raske illustrasjoner',
    ],
    weaknesses: [
      'Litt mindre finmasket hudtekstur og vanskeligere med lang tekst enn FLUX Pro og Ideogram',
    ],
    portraitScore: 4,
    editingScore: 2,
    textLogoScore: 3,
    censorshipLevel: 'Åpen (Open-Weight)',
    censorshipNote:
      'Åpen Apache 2.0-lisens! Selve modellen har ingen innebygd politisk eller kreativ sensur. Offentlige gratis-GPUer har kun et lett NSFW-filter.',
    videoCapability: 'Kun stillbilder (perfekt til raske storyboards før video).',
    builtIntoApp: true,
    howToUseInApp: 'Standard i «Gratis Studio (0 kr)» og «Hurtigutkast (4 øre)».',
  },
  {
    id: 'ideogram-v3',
    specialistId: 'ideogram_text',
    name: 'Ideogram V3 / V4',
    maker: 'Ideogram AI',
    tagline: 'Spesialisten på feilfri tekst i bilder, plakater, skilt og bokomslag',
    categoryBadge: 'Best på Tekst & Plakat',
    priceInfo: '~38–55 øre / bilde (via fal.ai)',
    speedInfo: '4–7 sek',
    bestFor: [
      'Plakater, invitasjoner, t-skjortetrykk, butikkskilt og emballasje med lang tekst',
      'Kombinasjon av fotorealisme og skarp typografi med riktig bokstavering',
      'Redaksjonell grafikk til sosiale medier og annonser',
    ],
    weaknesses: [
      'Portretthud kan av og til se litt mer polert/reklameaktig ut enn i FLUX Pro',
    ],
    portraitScore: 4,
    editingScore: 4,
    textLogoScore: 5,
    censorshipLevel: 'Balansert / Justerbar',
    censorshipNote:
      'Moderat kommersiell filtrering; tillater vanlig reklame, mote og kunst, men blokkerer eksplisitt innhold og kjendis-deepfakes.',
    videoCapability: 'Kun stillbilder og grafisk design.',
    builtIntoApp: true,
    howToUseInApp:
      'Velg sjangeren «Logo & Tekst» (eller spesialist «Ideogram V3») med FAL_KEY aktivert, og skriv ønsket tekst i anførselstegn "SLIK".',
  },
  {
    id: 'recraft-v3',
    specialistId: 'recraft_vector',
    name: 'Recraft V3 / V4 Design',
    maker: 'Recraft AI',
    tagline: 'Designernes favoritt for rene logoer, ikoner og skalerbar vektorgrafikk',
    categoryBadge: 'Best på Logo & Vektor',
    priceInfo: '~40 øre / bilde (via fal.ai)',
    speedInfo: '2–5 sek',
    bestFor: [
      'Minimalistiske firma-logoer, app-ikoner, emblemer og flate vektorillustrasjoner',
      'Konsistente ikonsett og skandinavisk merkevareidentitet',
      'Rene fargeflater uten fotostøy',
    ],
    weaknesses: [
      'Ikke laget for ansiktsredigering av ekte fotografier (bruk FLUX Kontext der)',
    ],
    portraitScore: 4,
    editingScore: 3,
    textLogoScore: 5,
    censorshipLevel: 'Balansert / Justerbar',
    censorshipNote: 'Kommersielt trygg modell tilpasset byrå- og merkevarebruk.',
    videoCapability: 'Kun stillbilde og vektorgrafikk.',
    builtIntoApp: true,
    howToUseInApp:
      'Velg spesialistmodellen «Recraft V3 · Logo & Vektor» i Skaperstudioet når FAL_KEY er lagt inn.',
  },
  {
    id: 'openai-gpt-image',
    specialistId: 'gpt_image',
    name: 'OpenAI GPT Image / DALL·E 3',
    maker: 'OpenAI',
    tagline: 'Forstår lange, innfløkte norske og engelske instrukser svært presist',
    categoryBadge: 'Best på Komplekse Scener',
    priceInfo: '~45–85 øre / bilde',
    speedInfo: '8–15 sek',
    bestFor: [
      'Bilder med mange spesifikke gjenstander («legg en rød bok til venstre for kaffekoppen og en katt i vinduet»)',
      'Infografikk, tegneserieruter og pedagogiske illustrasjoner',
      'Samtalestyrt konseptutvikling',
    ],
    weaknesses: [
      'Strengest sensur av alle modeller – avviser ofte opplasting/redigering av ekte ansikter, kjendiser, politikk og dramatisk action',
      'Foto kan iblant få en litt varm/glatt «AI-glød» sammenlignet med rå FLUX-optikk',
    ],
    portraitScore: 4,
    editingScore: 4,
    textLogoScore: 5,
    censorshipLevel: 'Streng',
    censorshipNote:
      'Svært streng innholds- og opphavsrettssensur: blokkerer kjente personer, varemerker, våpen, politisk satire og avviser ofte redigering av ekte personfoto.',
    videoCapability: 'Knyttet til Sora for video i OpenAI-økosystemet.',
    builtIntoApp: true,
    howToUseInApp: 'Legg inn OpenAI-nøkkelen under Innstillinger & Nøkler og velg OpenAI.',
  },
  {
    id: 'google-imagen3',
    specialistId: 'imagen3',
    name: 'Google Imagen 3 / Nano Banana',
    maker: 'Google DeepMind',
    tagline: 'Krystallklar lysrealisme, produktfoto og fargebalanse',
    categoryBadge: 'Sterk på Produkt & Lys',
    priceInfo: '~35–45 øre / bilde',
    speedInfo: '4–7 sek',
    bestFor: [
      'Rene produktbilder, interiør, mat og lyse kommersielle miljøbilder',
      'Naturlig fargegjengivelse uten overmettede kontraster',
    ],
    weaknesses: [
      'Streng sikkerhetsfiltrering rundt mennesker, barn og offentlige personer',
    ],
    portraitScore: 4,
    editingScore: 4,
    textLogoScore: 4,
    censorshipLevel: 'Streng',
    censorshipNote:
      'Streng moderering på linje med OpenAI, pluss usynlig SynthID-vannmerke i metadata.',
    videoCapability: 'Kobles direkte mot Google Veo 3 for kino-video med lyd.',
    builtIntoApp: true,
    howToUseInApp: 'Legg inn Gemini-nøkkelen under Innstillinger & Nøkler.',
  },
];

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
    recommendedModelName: 'Ideogram V3 / Recraft V3',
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
