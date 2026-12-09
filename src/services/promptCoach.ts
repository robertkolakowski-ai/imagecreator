import {
  AspectRatioId,
  GenreId,
  LensPresetId,
  LightingPresetId,
  SpecialistModelId,
} from '@agents/types';

export interface PromptDimensionCheck {
  id: 'subject' | 'details' | 'environment' | 'lighting' | 'framing';
  label: string;
  present: boolean;
  hint: string;
}

export interface SmartChipSuggestion {
  category: string;
  label: string;
  appendText: string;
}

export interface SmartSetupRecommendation {
  reason: string;
  actionLabel: string;
  genre?: GenreId;
  aspectRatio?: AspectRatioId;
  lens?: LensPresetId;
  lighting?: LightingPresetId;
  specialistModel?: SpecialistModelId;
  promptHint?: string;
}

export interface PromptCoachAnalysis {
  score: number; // 0..100
  levelLabel: 'Start-idé' | 'God skisse' | 'Sterk beskrivelse' | 'Studio Mester-prompt';
  coachAdvice: string;
  dimensions: PromptDimensionCheck[];
  quickChips: SmartChipSuggestion[];
  setupRecommendation: SmartSetupRecommendation | null;
}

export interface EnhancedPromptVariant {
  id: string;
  styleBadge: string;
  title: string;
  promptNo: string;
  whyItWorks: string;
  recommendedGenre: GenreId;
  recommendedAspect: AspectRatioId;
  recommendedLens: LensPresetId;
  recommendedLighting: LightingPresetId;
  recommendedSpecialist: SpecialistModelId;
}

export interface LinkedInQuickPreset {
  id: string;
  label: string;
  mode: 'edit_uploaded' | 'create_new';
  description: string;
  promptNo: string;
  aspectRatio: AspectRatioId;
  lens: LensPresetId;
  lighting: LightingPresetId;
}

export const LINKEDIN_QUICK_PRESETS: LinkedInQuickPreset[] = [
  {
    id: 'li-edit-scandi-office',
    label: '👔 LinkedIn: Kontor & Blazer (Eget foto)',
    mode: 'edit_uploaded',
    description: 'Beholder ansiktet ditt 100 %, bytter til blazer og lyst nordisk kontor',
    promptNo:
      'Bytt klær til en skreddersydd marineblå blazer over en hvit skjorte, bytt bakgrunnen til et lyst moderne skandinavisk kontor ute av fokus, og gi mykt flatterende portrettlys mens personens ansikt og smil beholdes helt uendret',
    aspectRatio: '4:5',
    lens: '85mm-f1.4',
    lighting: 'nordic-overcast',
  },
  {
    id: 'li-edit-studio-clean',
    label: '📸 LinkedIn: Klassisk Studio (Eget foto)',
    mode: 'edit_uploaded',
    description: 'Nøytral varmgrå studiobakgrunn og profesjonelt tre-punkts lys',
    promptNo:
      'Plasser personen foran en ren, rolig varmgrå studiobakgrunn med profesjonell tre-punkts softboks-belysning, pen mørk dressjakke og naturlig skarp hudtekstur mens ansiktet beholdes identisk',
    aspectRatio: '1:1',
    lens: '85mm-f1.4',
    lighting: 'studio-softbox',
  },
  {
    id: 'li-edit-outdoor-bjorvika',
    label: '🌤️ LinkedIn: Utendørs Gründer/Tech (Eget foto)',
    mode: 'edit_uploaded',
    description: 'Avslappet profesjonell stil utendørs i moderne bymiljø med bokeh',
    promptNo:
      'Bytt antrekk til en stilren mørk merinoull-genser under en pen frakk, sett bakgrunnen til moderne nordisk byarkitektur med myk optisk uskarphet i naturlig dagslys, og behold personens ansikt helt uendret',
    aspectRatio: '4:5',
    lens: '85mm-f1.4',
    lighting: 'nordic-overcast',
  },
  {
    id: 'li-new-advisor',
    label: '✨ Nytt Portrett: Nordisk Rådgiver / Leder',
    mode: 'create_new',
    description: 'Genererer et fotorealistisk bedriftsportrett fra bunnen med ekte hudtekstur',
    promptNo:
      'Profesjonelt halvnært LinkedIn-portrett av en vennlig skandinavisk leder i 35-årsalderen med trygt naturlig smil, ikledd marineblå ullblazer og lys skjorte, mykt vinduslys fra siden i et lyst nordisk kontor med eikedetaljer svakt ute av fokus, skarp fokus på øynene',
    aspectRatio: '4:5',
    lens: '85mm-f1.4',
    lighting: 'nordic-overcast',
  },
];

export interface StepBuilderCategory {
  id: string;
  stepTitle: string;
  helpText: string;
  options: Array<{ label: string; text: string }>;
}

export const STEP_BY_STEP_BUILDER: StepBuilderCategory[] = [
  {
    id: 'subject',
    stepTitle: '1. Hvem eller hva er hovedmotivet?',
    helpText:
      'Start alltid med selve hovedmotivet først i setningen – bilde-AI vektlegger de første ordene tyngst!',
    options: [
      {
        label: 'Ung kvinne (portrett)',
        text: 'Ung skandinavisk kvinne med naturlig varmt uttrykk',
      },
      {
        label: 'Mann i blazer (LinkedIn)',
        text: 'Profesjonell mann i 40-årene i mørkeblå blazer med trygt smil',
      },
      {
        label: 'Eldre kystfisker',
        text: 'Værbitt norsk fisker med karakteristisk skjegg og gul oljehyre',
      },
      { label: 'Familie / Venner', text: 'To gode venner i turklær som ler naturlig sammen' },
      { label: 'Dyr i natur', text: 'Majestetisk fjellrev med tykk hvit vinterpels' },
      {
        label: 'Produkt / Emballasje',
        text: 'Eksklusiv parfymeflaske i klart glass med børstet messinglokk',
      },
      {
        label: 'Mat & Kaffe',
        text: 'Nybakt norsk kanelbolle med perlesukker ved siden av en dampende kaffekopp',
      },
      {
        label: 'Moderne arkitektur',
        text: 'Arkitekttegnet norsk tømmerhytte med store panoramavinduer',
      },
    ],
  },
  {
    id: 'environment',
    stepTitle: '2. Hvor skjer det? (Sted & Bakgrunn)',
    helpText: 'Et konkret miljø gir bildet dybde, kontekst og ekte refleksjoner.',
    options: [
      {
        label: 'Operaen i Oslo',
        text: 'foran Operaen i Oslo med hvit marmor og Oslofjorden i bakgrunnen',
      },
      {
        label: 'Lyst nordisk kontor',
        text: 'i et lyst moderne skandinavisk kontor med eiketre og grønne planter',
      },
      {
        label: 'Lofoten / Fjord',
        text: 'ved en dramatisk fjord i Lofoten omgitt av bratte snødekte fjelltopper',
      },
      {
        label: 'Bryggen i Bergen',
        text: 'langs de historiske trehusene på Bryggen i Bergen med våt brostein',
      },
      { label: 'Koselig kafé', text: 'ved et rustikt eikebord inne på en lun nordisk spesialkafé' },
      {
        label: 'Rent fotostudio',
        text: 'foran en rolig varmgrå studiobakgrunn uten forstyrrende elementer',
      },
    ],
  },
  {
    id: 'lighting',
    stepTitle: '3. Hvordan er lyset og været?',
    helpText: 'Lys er forskjellen på et flatt AI-bilde og et ekte fotografi!',
    options: [
      { label: 'Myk blåtime', text: 'i klar nordisk blåtime med varm gyllen glød fra vinduene' },
      {
        label: 'Lav kveldssol',
        text: 'badet i lav varm kveldssol med lange myke skygger og motlys i håret',
      },
      {
        label: 'Flatterende vinduslys',
        text: 'opplyst av mykt naturlig dagslys fra et stort sidevindu',
      },
      {
        label: 'Etter regnvær',
        text: 'rett etter et regnskyll med blanke vannspeilinger på bakken',
      },
      {
        label: 'Morgentåke',
        text: 'i stille morgentåke der solstrålene bryter forsiktig gjennom disen',
      },
    ],
  },
  {
    id: 'framing',
    stepTitle: '4. Utsnitt, fokus & detaljer',
    helpText: 'Fortell kameraet hvor nært det skal stå og hva som skal være skarpt.',
    options: [
      {
        label: 'Halvnært portrett (uskarp bakgrunn)',
        text: 'halvnært utsnitt med kremet uskarp bakgrunn og skarp fokus på øynene',
      },
      {
        label: 'Vidvinkel (vis hele stedet)',
        text: 'vidvinkel-komposisjon med forgrunn, mellomgrunn og storslått dybde',
      },
      {
        label: 'Nærbilde / Makro',
        text: 'detaljert nærbilde som fremhever ekte materialtekstur og små dråper',
      },
      {
        label: 'Lav kameravinkel',
        text: 'tatt fra en lav, dynamisk kameravinkel som gir motivet tyngde',
      },
    ],
  },
];

export function analyzePromptQuality(
  rawPrompt: string,
  genre: GenreId,
  hasReferenceImage: boolean,
  currentAspect: AspectRatioId,
  currentLens: LensPresetId,
  currentSpecialist: SpecialistModelId
): PromptCoachAnalysis {
  const p = rawPrompt.trim();
  const lower = p.toLowerCase();

  // Spesialmodus hvis bruker redigerer et opplastet bilde med FLUX Kontext
  if (hasReferenceImage) {
    const hasEditAction =
      /(bytt|endre|gjør|sett|fjern|legg\s+til|plasser|tilpass|forbedre|change|replace|make|keep|wear)/i.test(
        p
      );
    const mentionsKeepFace =
      /(behold|uendret|samme\s+person|ansikt|identitet|keep|unchanged|same\s+person)/i.test(p);
    const mentionsLightOrBg =
      /(bakgrunn|kontor|studio|lys|sol|blåtime|utendørs|background|lighting)/i.test(p);

    const dims: PromptDimensionCheck[] = [
      {
        id: 'subject',
        label: 'Konkret endring',
        present: hasEditAction || p.length >= 12,
        hint: 'Beskriv tydelig HVA som skal endres (f.eks. «bytt til mørkeblå blazer»)',
      },
      {
        id: 'details',
        label: 'Identitetslås (Ansikt)',
        present: mentionsKeepFace,
        hint: 'Skriv gjerne «behold ansiktet uendret» når du justerer portretter/LinkedIn-bilder',
      },
      {
        id: 'lighting',
        label: 'Bakgrunn & Lys',
        present: mentionsLightOrBg,
        hint: 'Beskriv ønsket bakgrunn og lys (f.eks. «lyst skandinavisk kontor med mykt dagslys»)',
      },
    ];

    const score = Math.min(
      100,
      25 + (dims[0].present ? 30 : 0) + (dims[1].present ? 25 : 0) + (dims[2].present ? 20 : 0)
    );

    const chips: SmartChipSuggestion[] = [];
    if (!hasEditAction) {
      chips.push({
        category: 'Antrekk',
        label: '+ Bytt til marineblå blazer & skjorte',
        appendText: 'bytt klær til en skreddersydd marineblå blazer og hvit skjorte',
      });
    }
    if (!mentionsLightOrBg) {
      chips.push({
        category: 'Bakgrunn',
        label: '+ Lyst skandinavisk kontor (uskarp)',
        appendText: 'med et lyst moderne skandinavisk kontor svakt ute av fokus i bakgrunnen',
      });
      chips.push({
        category: 'Studiolys',
        label: '+ Mykt profesjonelt portrettlys',
        appendText: 'opplyst av mykt flatterende portrettlys',
      });
    }
    if (!mentionsKeepFace) {
      chips.push({
        category: 'Viktig for portrett',
        label: '+ Behold ansiktet helt uendret',
        appendText: 'mens personens ansikt, trekk og uttrykk beholdes helt uendret',
      });
    }

    return {
      score,
      levelLabel:
        score >= 85 ? 'Studio Mester-prompt' : score >= 60 ? 'Sterk beskrivelse' : 'God skisse',
      coachAdvice: !hasEditAction
        ? 'Du har lastet opp et bilde (FLUX Kontext er aktiv!). Fortell nå med enkle ord hva du vil endre – f.eks. klær, bakgrunn eller lys.'
        : !mentionsKeepFace
          ? 'Tips for bilderedigering: Klikk «+ Behold ansiktet helt uendret» under hvis du vil være 100 % sikker på at personen beholder egne trekk.'
          : 'Strålende redigeringsinstruks! FLUX Kontext endrer kun det du ba om og bevarer resten naturlig.',
      dimensions: dims,
      quickChips: chips,
      setupRecommendation: null,
    };
  }

  // Vanlig Tekst-til-Bilde analyse over de 5 gylne søylene
  const wordCount = p ? p.split(/\s+/).length : 0;
  const hasSubject = wordCount >= 2;
  const hasDetails =
    wordCount >= 6 ||
    /(ull|kåpe|blazer|skjorte|kjole|jakke|rød|blå|hvit|svart|gyllen|smil|blikk|skjegg|hår|glass|treverk|marmor|stein|detalj|gammel|ung|modern|minimalist)/i.test(
      lower
    );
  const hasEnvironment =
    /(foran|bak|i\s+oslo|bergen|lofoten|trollstigen|fjord|fjell|skog|gate|kontor|studio|kafé|kafe|hytte|strand|hav|by|rom|stue|bakgrunn|utendørs|innendørs|operaen|bryggen|preikestolen)/i.test(
      lower
    );
  const hasLighting =
    /(sol|lys|blåtime|skumring|kveld|morgen|regn|tåke|snø|nordlys|skygge|glød|overcast|vinduslys|motlys|softbox|refleksjon)/i.test(
      lower
    );
  const hasFraming =
    /(portrett|nærbilde|halvnært|helfigur|vidvinkel|makro|uskarp|bokeh|fokus|vinkel|perspektiv|komposisjon|oversiktsbilde|85mm|35mm|24mm)/i.test(
      lower
    );

  const dimensions: PromptDimensionCheck[] = [
    {
      id: 'subject',
      label: 'Motiv',
      present: hasSubject,
      hint: 'Hvem eller hva skal vises?',
    },
    {
      id: 'details',
      label: 'Detaljer/Stil',
      present: hasDetails,
      hint: 'Klær, farger, uttrykk eller materialer',
    },
    {
      id: 'environment',
      label: 'Sted/Miljø',
      present: hasEnvironment,
      hint: 'Hvor befinner motivet seg?',
    },
    {
      id: 'lighting',
      label: 'Lys/Vær',
      present: hasLighting,
      hint: 'Kveldssol, blåtime, vinduslys, regn...',
    },
    {
      id: 'framing',
      label: 'Utsnitt',
      present: hasFraming,
      hint: 'Nærbilde, halvnært, vidvinkel, fokus',
    },
  ];

  const presentCount = dimensions.filter((d) => d.present).length;
  const rawScore =
    p.length === 0 ? 0 : Math.min(100, presentCount * 18 + Math.min(12, Math.floor(wordCount / 2)));

  const levelLabel: PromptCoachAnalysis['levelLabel'] =
    rawScore >= 82
      ? 'Studio Mester-prompt'
      : rawScore >= 56
        ? 'Sterk beskrivelse'
        : rawScore >= 30
          ? 'God skisse'
          : 'Start-idé';

  // Detekter type motiv for skreddersydde norske forslag!
  const isPerson =
    /(kvinne|dame|mann|jente|gutt|person|portrett|fisker|leder|rådgiver|ansikt|linkedin|cv)/i.test(
      lower
    ) || genre === 'portrait';
  const isLogoOrText =
    /(logo|skilt|plakat|tekst|emblem|ikon|tittel|bokstav)/i.test(lower) || genre === 'design_logo';
  const isProduct =
    /(produkt|flaske|kopp|klokke|sko|mat|kanelbolle|kaffe|parfyme|emballasje)/i.test(lower) ||
    genre === 'product';

  const quickChips: SmartChipSuggestion[] = [];

  if (!hasDetails) {
    if (isPerson) {
      quickChips.push(
        {
          category: 'Antrekk & Uttrykk',
          label: '+ Beige ullkåpe & varmt smil',
          appendText: 'ikledd en stilren beige ullkåpe med et naturlig varmt smil',
        },
        {
          category: 'LinkedIn-stil',
          label: '+ Marineblå blazer & trygt blikk',
          appendText: 'i mørkeblå blazer og lys skjorte med vennlig, selvsikkert blikk mot kamera',
        }
      );
    } else if (isLogoOrText) {
      quickChips.push({
        category: 'Stil',
        label: '+ Rent skandinavisk vektordesign',
        appendText:
          'i rent minimalistisk skandinavisk uttrykk med balanserte linjer og høy kontrast',
      });
    } else if (isProduct) {
      quickChips.push({
        category: 'Materiale',
        label: '+ Friske vanndråper & taktil overflate',
        appendText: 'med sylskarpe materialdetaljer og fine duggdråper på overflaten',
      });
    } else {
      quickChips.push({
        category: 'Detaljrikdom',
        label: '+ Naturlige teksturer & rike detaljer',
        appendText: 'med autentiske overflateteksturer og naturlige fargetoner',
      });
    }
  }

  if (!hasEnvironment && !isLogoOrText) {
    if (isPerson) {
      quickChips.push(
        {
          category: 'Miljø',
          label: '+ Lyst skandinavisk kontor',
          appendText: 'i et lyst moderne nordisk kontormiljø med varmt eiketre i bakgrunnen',
        },
        {
          category: 'Utemiljø',
          label: '+ Moderne vannkant i Oslo',
          appendText: 'langs vannkanten i Bjørvika med moderne arkitektur og fjorden bak',
        }
      );
    } else {
      quickChips.push({
        category: 'Omgivelser',
        label: '+ Dramatisk norsk fjord & fjell',
        appendText: 'omgitt av dyp norsk fjord, blanke svaberg og dramatiske fjell i det fjerne',
      });
    }
  }

  if (!hasLighting && !isLogoOrText) {
    quickChips.push(
      {
        category: 'Lys',
        label: '+ Nordisk blåtime & varm glød',
        appendText: 'i klar nordisk blåtime med varm gyllen belysning som skaper dybde',
      },
      {
        category: 'Lys',
        label: '+ Mykt naturlig vindus-/dagslys',
        appendText: 'opplyst av mykt, flatterende skandinavisk dagslys uten harde skygger',
      },
      {
        category: 'Vær & Refleksjon',
        label: '+ Våt bakke etter regn med speilinger',
        appendText: 'med våte flater etter regn som speiler lyset naturlig',
      }
    );
  }

  if (!hasFraming && !isLogoOrText) {
    if (isPerson) {
      quickChips.push({
        category: 'Kamera-utsnitt',
        label: '+ Halvnært portrett med uskarp bakgrunn',
        appendText:
          'halvnært redaksjonelt portrett med kremet uskarp bakgrunn og skarp fokus på øynene',
      });
    } else {
      quickChips.push({
        category: 'Komposisjon',
        label: '+ Kinematisk dybde & tydelig forgrunn',
        appendText: 'komponert med tydelig forgrunn og dyp perspektivfølelse',
      });
    }
  }

  if (isLogoOrText && !/["«»']/.test(p)) {
    quickChips.push({
      category: 'Tekst-triks',
      label: '+ Legg til eksakt tekst i "anførselstegn"',
      appendText: 'med teksten "FIRMANAVN" i skarp moderne typografi',
    });
  }

  // Smart Oppsett- & Modellrådgiver hvis brukerens tekst tyder på en spesifikk oppgave!
  let setupRecommendation: SmartSetupRecommendation | null = null;

  if (
    /(linkedin|cv[-\s]?bilde|jobbportrett|headshot|profilbilde)/i.test(lower) &&
    (genre !== 'portrait' || currentLens !== '85mm-f1.4' || currentAspect === '16:9')
  ) {
    setupRecommendation = {
      reason:
        'Du lager et LinkedIn-/jobbportrett! 85mm portrettlinse og 4:5 høydeformat gir langt mer naturlige ansiktsproporsjoner og profesjonell uskarp bakgrunn (eller last opp egen selfie for å beholde ansiktet ditt med FLUX Kontext).',
      actionLabel: 'Aktiver LinkedIn-oppsett (Portrett · 4:5 · 85mm)',
      genre: 'portrait',
      aspectRatio: '4:5',
      lens: '85mm-f1.4',
      lighting: 'nordic-overcast',
      specialistModel: 'flux_photoreal',
    };
  } else if (
    isPerson &&
    /(portrett|ansikt|nærbilde\s+av\s+(en|ei))/i.test(lower) &&
    genre === 'photorealism' &&
    currentLens === 'auto'
  ) {
    setupRecommendation = {
      reason:
        'For nære menneskeportretter gir «Portrett & Mote» med 85mm f/1.4 linse ekte hudporer og myk optisk bokeh uten vidvinkel-forvrengning.',
      actionLabel: 'Optimaliser for Portrett (85mm f/1.4)',
      genre: 'portrait',
      aspectRatio: '4:5',
      lens: '85mm-f1.4',
    };
  } else if (/(logo|skilt|plakat|emblem)/i.test(lower) && genre !== 'design_logo') {
    setupRecommendation = {
      reason:
        'Skal bildet inneholde logo eller lesbar tekst? Bytt til «Logo & Tekst» (rutes til Ideogram V3 / Recraft V3 ved Pro-nøkkel) og sett selve teksten i "anførselstegn".',
      actionLabel: 'Bytt til Logo & Tekst-spesialist',
      genre: 'design_logo',
      aspectRatio: '1:1',
      specialistModel: 'ideogram_text',
    };
  } else if (
    /(bytt\s+bakgrunn|bytt\s+klær|endre\s+bildet|mitt\s+bilde|behold\s+ansikt)/i.test(lower) &&
    currentSpecialist !== 'flux_kontext_edit'
  ) {
    setupRecommendation = {
      reason:
        'Vil du endre et eksisterende bilde eller tilpasse et foto av deg selv? Last opp bildet i «Bilde-redigering (FLUX Kontext)»-panelet så beholdes ansiktet 100 %!',
      actionLabel: 'Sett modus til FLUX Kontext Bilderedigering',
      specialistModel: 'flux_kontext_edit',
    };
  }

  let coachAdvice = '';
  if (!p) {
    coachAdvice =
      'Start med 3–4 enkle ord om hva du vil se (f.eks. «ung dame foran operaen i oslo»), eller klikk «Bygg med mal» / «LinkedIn-hjelper» for ferdig veiledning!';
  } else if (!hasLighting && !isLogoOrText) {
    coachAdvice =
      'Godt motiv! Legg til LYS eller VÆR (f.eks. «myk blåtime», «lav kveldssol» eller «naturlig vinduslys») – det er enkeltgrepet som øker fotokvaliteten mest.';
  } else if (!hasDetails) {
    coachAdvice =
      'Tips: Nevner du 1–2 konkrete detaljer (f.eks. klær, farge eller materiale) unngår AI-en kjedelige standardvalg.';
  } else if (!hasFraming && !isLogoOrText) {
    coachAdvice =
      'Nesten helt i mål! Velg gjerne utsnitt (f.eks. «halvnært portrett med uskarp bakgrunn» eller «vidvinkel») så treffer kameraet akkurat slik du ser for deg.';
  } else {
    coachAdvice =
      'Meget sterk beskrivelse! Motivet, miljøet og stemningen spiller godt sammen – klar til generering.';
  }

  return {
    score: rawScore,
    levelLabel,
    coachAdvice,
    dimensions,
    quickChips: quickChips.slice(0, 5),
    setupRecommendation,
  };
}

/**
 * Lager 3 rike, gjennomtenkte norske prompt-varianter ut fra brukerens korte tekst!
 */
export function buildThreePromptSuggestions(
  rawPrompt: string,
  genre: GenreId,
  hasReferenceImage: boolean
): EnhancedPromptVariant[] {
  const base = rawPrompt.trim() || 'Ung kvinne foran Operaen i Oslo';
  const lower = base.toLowerCase();

  if (hasReferenceImage) {
    return [
      {
        id: 'edit-natural-linkedin',
        styleBadge: '1. Naturlig LinkedIn-oppgradering',
        title: 'Skandinavisk Kontor & Blazer (Beholder ansiktet)',
        promptNo: `${base ? `${base}, ` : ''}ikledd en velsittende marineblå blazer og hvit skjorte i et lyst skandinavisk kontor med mykt naturlig vinduslys, mens personens eksakte ansiktstrekk, øyne og naturlige hudtekstur beholdes helt uendret`,
        whyItWorks:
          'Gir FLUX Kontext krystallklar beskjed om å låse ansiktet ditt mens klær og rotete bakgrunn oppgraderes profesjonelt.',
        recommendedGenre: 'portrait',
        recommendedAspect: '4:5',
        recommendedLens: '85mm-f1.4',
        recommendedLighting: 'nordic-overcast',
        recommendedSpecialist: 'flux_kontext_edit',
      },
      {
        id: 'edit-studio-headshot',
        styleBadge: '2. Klassisk Studio-portrett',
        title: 'Ren varmgrå studiobakgrunn & Proff lyssetting',
        promptNo: `${base ? `${base}, ` : ''}plassert foran en rolig varmgrå studiobakgrunn med balansert tre-punkts portrettbelysning og pent formelt antrekk, behold personens ansikt og identitet 100 % likt originalbildet`,
        whyItWorks:
          'Fjerner alt forstyrrende i bakgrunnen – ideelt for bedriftsnettsider, CV, foredragsholder-profil og LinkedIn.',
        recommendedGenre: 'portrait',
        recommendedAspect: '1:1',
        recommendedLens: '85mm-f1.4',
        recommendedLighting: 'studio-softbox',
        recommendedSpecialist: 'flux_kontext_edit',
      },
      {
        id: 'edit-cinematic-env',
        styleBadge: '3. Redaksjonelt Utemiljø',
        title: 'Moderne bymiljø med kremet dybdeskarphet',
        promptNo: `${base ? `${base}, ` : ''}utendørs i moderne nordisk arkitektur med kremet optisk uskarphet i bakgrunnen og mykt ettermiddagslys, behold personens eksakte ansikt og naturlige uttrykk uendret`,
        whyItWorks:
          'Gir et moderne, tilgjengelig «gründer/leder i felten»-uttrykk uten å se stivt eller oppstilt ut.',
        recommendedGenre: 'portrait',
        recommendedAspect: '4:5',
        recommendedLens: '85mm-f1.4',
        recommendedLighting: 'golden-hour',
        recommendedSpecialist: 'flux_kontext_edit',
      },
    ];
  }

  const isLogo = genre === 'design_logo' || /(logo|skilt|plakat|emblem)/i.test(lower);
  if (isLogo) {
    return [
      {
        id: 'logo-scandi',
        styleBadge: '1. Skandinavisk Minimalisme',
        title: 'Ren geometrisk merkevarelogo',
        promptNo: `${base}, rent skandinavisk vektordesign med presis geometri, balansert luft rundt symbolet, dyp skifergrå og varm børstet bronse på lys ren bakgrunn`,
        whyItWorks:
          'Tydelige fargevalg og «balansert luft» hindrer at AI-en lager overfylte og rotete symboler.',
        recommendedGenre: 'design_logo',
        recommendedAspect: '1:1',
        recommendedLens: 'auto',
        recommendedLighting: 'studio-softbox',
        recommendedSpecialist: 'recraft_vector',
      },
      {
        id: 'logo-editorial-poster',
        styleBadge: '2. Moderne Plakat & Typografi',
        title: 'Sterk kontrast og sylskarp bokstavering',
        promptNo: `${base}, prisvinnende nordisk grafisk plakatdesign, skarp lesbar typografi med perfekt bokstavavstand, dristig fargekomposisjon og tydelig visuelt blikkfang`,
        whyItWorks:
          'Optimalisert for Ideogram V3 og FLUX sin tekstmotor slik at bokstaver blir skarpe og rette.',
        recommendedGenre: 'design_logo',
        recommendedAspect: '4:5',
        recommendedLens: 'auto',
        recommendedLighting: 'studio-softbox',
        recommendedSpecialist: 'ideogram_text',
      },
      {
        id: 'logo-embossed-mockup',
        styleBadge: '3. Taktil Presentasjon på Papir',
        title: 'Preget logo på tykt bomullspapir',
        promptNo: `${base}, presentert som eksklusivt blindpreg og varm folie på teksturert ubleket bomullspapir i mykt naturlig sidelys`,
        whyItWorks:
          'Gir en realistisk presentasjon som ser ut som et ferdig trykket visittkort eller bokomslag.',
        recommendedGenre: 'product',
        recommendedAspect: '4:5',
        recommendedLens: '100mm-macro',
        recommendedLighting: 'nordic-overcast',
        recommendedSpecialist: 'ideogram_text',
      },
    ];
  }

  const isPortraitOrPerson =
    genre === 'portrait' ||
    /(kvinne|dame|mann|jente|gutt|person|portrett|fisker|leder|linkedin)/i.test(lower);

  if (isPortraitOrPerson) {
    return [
      {
        id: 'person-authentic',
        styleBadge: '1. Naturlig & Autentisk (Anbefalt)',
        title: 'Ekte fotografi med naturlig hud og nordisk dagslys',
        promptNo: `${base}, ikledd tidløse nordiske kvalitetsklær i ull og lin, naturlig avslappet blikk, mykt skandinavisk dagslys som fremhever ekte hudtekstur og klare øyne, halvnært utsnitt med behagelig uskarp bakgrunn`,
        whyItWorks:
          'Unngår overdreven dramatikk og «AI-glans» – ser ut som et ekte Leica-portrett tatt av en profesjonell fotograf.',
        recommendedGenre: 'portrait',
        recommendedAspect: '4:5',
        recommendedLens: '85mm-f1.4',
        recommendedLighting: 'nordic-overcast',
        recommendedSpecialist: 'flux_photoreal',
      },
      {
        id: 'person-cinematic',
        styleBadge: '2. Kinematisk Blåtime & Dybde',
        title: 'Stemningsfull filmfølelse med lyskontrast',
        promptNo: `${base}, fotografert i klar nordisk blåtime der kjølig kveldslys møter varm gyllen glød fra omgivelsene, våte refleksjoner i bakken, filmatisk 35mm utsnitt med rik romfølelse og skarp fokus på ansiktet`,
        whyItWorks:
          'Kontrasten mellom kaldt blåtimelys og varme lyskilder gir umiddelbar dybde og kinostemning.',
        recommendedGenre: 'photorealism',
        recommendedAspect: '16:9',
        recommendedLens: '35mm-f2',
        recommendedLighting: 'blue-hour',
        recommendedSpecialist: 'flux_photoreal',
      },
      {
        id: 'person-golden-editorial',
        styleBadge: '3. Varm Kveldssol & Magasinstil',
        title: 'Gyllent motlys og sylskarp optisk bokeh',
        promptNo: `${base}, lav gyllen ettermiddagssol som gir et mykt lysriss i håret, varme naturlige fargetoner, 85mm portrettoptikk med dyp kremet bakgrunnsuskarphet og levende øyekontakt`,
        whyItWorks:
          'Lavt sidelys/motlys skiller personen tydelig ut fra bakgrunnen og gir et eksklusivt magasinuttrykk.',
        recommendedGenre: 'portrait',
        recommendedAspect: '4:5',
        recommendedLens: '85mm-f1.4',
        recommendedLighting: 'golden-hour',
        recommendedSpecialist: 'flux_photoreal',
      },
    ];
  }

  // Generell / Sted / Natur / Produkt / Kunst
  return [
    {
      id: 'gen-natural',
      styleBadge: '1. Skarp Dokumentarisk Realisme',
      title: 'Naturlig lys, ekte materialer og klar dybde',
      promptNo: `${base}, fotografert i klart naturlig nordisk dagslys med autentiske overflateteksturer, balanserte farger, tydelig forgrunn og krystallklar skarphet helt ut i horisonten`,
      whyItWorks:
        'Gir et rent, troverdig fotografi uten overdrevne filtre – lar selve motivet stå i hovedrollen.',
      recommendedGenre: genre,
      recommendedAspect: '16:9',
      recommendedLens: '35mm-f2',
      recommendedLighting: 'nordic-overcast',
      recommendedSpecialist: 'flux_photoreal',
    },
    {
      id: 'gen-atmospheric',
      styleBadge: '2. Dramatisk Nordisk Stemning',
      title: 'Blåtime, vær, speilinger og lysglød',
      promptNo: `${base}, i stemningsfull blåtime rett etter regn med blanke vannspeilinger, lett drivende dis og varm gyllen belysning som skaper sterk kontrast og romfølelse`,
      whyItWorks: 'Våte flater og blåtime gir bilde-AI konkrete fysiske refleksjoner å jobbe med.',
      recommendedGenre: genre,
      recommendedAspect: '16:9',
      recommendedLens: '24mm-wide',
      recommendedLighting: 'blue-hour',
      recommendedSpecialist: 'flux_photoreal',
    },
    {
      id: 'gen-closeup',
      styleBadge: '3. Detalj- & Nærfokus',
      title: 'Tett på materialitet og lysbrytning',
      promptNo: `${base}, tett redaksjonell komposisjon med lav kameravinkel, mykt varmt sidelys som fremhever hver minste teksturdetalj og behagelig optisk uskarp bakgrunn`,
      whyItWorks:
        'Tvinger kameraet tettere på motivet slik at bildet føles nært og taktilt fremfor fjernt.',
      recommendedGenre: genre,
      recommendedAspect: '4:5',
      recommendedLens: '50mm-leica',
      recommendedLighting: 'golden-hour',
      recommendedSpecialist: 'flux_photoreal',
    },
  ];
}
