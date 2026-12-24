import { parseSemanticStudioIntent } from '@agents/studio-graph/intentParser';

export interface PortraitChoice {
  id: string;
  label: string;
  /** Instruks når brukeren har lastet opp et bilde. */
  editNo: string;
  /** Beskrivelse når et helt nytt portrett lages. */
  describeNo: string;
}

export const KEEP_CLOTHES = 'keep';
export const CUSTOM_CLOTHES = 'custom';
export const AUTO_BACKGROUND = 'auto';

export const OPTIMAL_LINKEDIN_NOTE = 'gjør bildet optimalt for linkedin';

export const CLOTHES_CHOICES: PortraitChoice[] = [
  { id: KEEP_CLOTHES, label: 'Behold mine', editNo: 'behold klærne', describeNo: '' },
  {
    id: 'blazer',
    label: 'Marineblå blazer',
    editNo: 'Bytt antrekk til en moderne marineblå blazer over en lys skjorte',
    describeNo: 'i marineblå blazer over en lys skjorte',
  },
  {
    id: 'suit',
    label: 'Mørk dress',
    editNo: 'Bytt antrekk til en skreddersydd koksgrå dressjakke og hvit skjorte',
    describeNo: 'i skreddersydd koksgrå dressjakke og hvit skjorte',
  },
  {
    id: 'wool',
    label: 'Sandfarget blazer',
    editNo: 'Bytt antrekk til en sandfarget ullblazer og åpen hvit skjorte',
    describeNo: 'i sandfarget ullblazer og åpen hvit skjorte',
  },
  {
    id: 'cardigan',
    label: 'Skjorte og cardigan',
    editNo: 'Bytt antrekk til en ren lys blå skjorte og mørk cardigan',
    describeNo: 'i lys blå skjorte og mørk cardigan',
  },
  {
    id: 'shirt',
    label: 'Lys skjorte',
    editNo: 'Bytt antrekk til en ren lys blå skjorte med åpen krage',
    describeNo: 'i lys blå skjorte med åpen krage',
  },
  {
    id: 'sweater',
    label: 'Mørk genser',
    editNo: 'Bytt antrekk til en enkel sort finstrikket genser',
    describeNo: 'i en enkel sort finstrikket genser',
  },
  {
    id: 'jacket',
    label: 'Genser og jakke',
    editNo: 'Bytt antrekk til en sort finstrikket merinogenser under en strukturjakke',
    describeNo: 'i sort merinogenser under en strukturjakke',
  },
  {
    id: 'coat',
    label: 'Frakk',
    editNo: 'Bytt antrekk til en pen mørk frakk over en strikket genser',
    describeNo: 'i en pen mørk frakk over en strikket genser',
  },
  { id: CUSTOM_CLOTHES, label: 'Skriv selv', editNo: '', describeNo: '' },
];

export const BACKGROUND_CHOICES: PortraitChoice[] = [
  { id: AUTO_BACKGROUND, label: 'Automatisk', editNo: '', describeNo: '' },
  { id: 'keep', label: 'Behold min', editNo: 'behold bakgrunnen', describeNo: '' },
  {
    id: 'studio',
    label: 'Grå studio',
    editNo: 'sett bakgrunnen til en rolig varmgrå studiobakgrunn med balansert portrettlys',
    describeNo: 'foran en rolig varmgrå studiobakgrunn',
  },
  {
    id: 'office',
    label: 'Lyst kontor',
    editNo:
      'sett bakgrunnen til et lyst skandinavisk kontor med eiketre og glass, svakt ute av fokus i mykt dagslys',
    describeNo: 'med et lyst skandinavisk kontor ute av fokus i bakgrunnen',
  },
  {
    id: 'atelier',
    label: 'Arkitektstudio',
    editNo:
      'sett bakgrunnen til et lyst nordisk arkitektstudio med betong og varmt treverk ute av fokus, redaksjonelt sidelys',
    describeNo: 'i et lyst arkitektstudio med mykt naturlig sidelys',
  },
  {
    id: 'library',
    label: 'Bøker og treverk',
    editNo:
      'sett bakgrunnen til et lyst, rolig fagmiljø med bøker og treverk, svakt ute av fokus i naturlig dagslys',
    describeNo: 'i et lyst fagmiljø med bøker og treverk mykt ute av fokus',
  },
  {
    id: 'outdoor',
    label: 'Ute i byen',
    editNo:
      'sett bakgrunnen til et moderne nordisk bymiljø ved vannet, ute av fokus i mykt dagslys',
    describeNo: 'utendørs med moderne nordisk by ute av fokus i bakgrunnen',
  },
];

const NEW_PORTRAIT_NO =
  'Profesjonelt skandinavisk LinkedIn-portrett med flatterende naturlig portrettbelysning, ekte hudtekstur og naturlig uttrykk';

export interface PortraitPromptInput {
  hasPhoto: boolean;
  /** Teksten brukeren selv har skrevet. */
  note: string;
  retouchFragments: string[];
  clothesId: string;
  customClothes: string;
  backgroundId: string;
  /** Ett-trykks-knappen: legg til den ferdige LinkedIn-forbedringen. */
  optimize?: boolean;
}

/** Sier om brukerens egen tekst allerede bestemmer klær eller bakgrunn. */
export function noteOverrides(note: string): { clothes: boolean; background: boolean } {
  if (!note.trim()) return { clothes: false, background: false };
  const rd = parseSemanticStudioIntent('', note).retouchDirectives;
  return {
    clothes: Boolean(rd.customClothesNo) || rd.clothesFromText === true,
    background: rd.keepOriginalBackground || Boolean(rd.customBackgroundNo),
  };
}

export function buildPortraitPrompt(input: PortraitPromptInput): {
  prompt: string;
  priorityNote: string;
} {
  const note = input.note.trim();
  const overrides = noteOverrides(note);
  const clothes = CLOTHES_CHOICES.find((c) => c.id === input.clothesId) ?? CLOTHES_CHOICES[0];
  const background =
    BACKGROUND_CHOICES.find((b) => b.id === input.backgroundId) ?? BACKGROUND_CHOICES[0];
  const custom = clothes.id === CUSTOM_CLOTHES ? input.customClothes.trim() : '';

  const clothesEdit = custom ? `Bytt antrekk til ${custom}` : clothes.editNo;
  const clothesNew = custom ? `iført ${custom}` : clothes.describeNo;

  if (!input.hasPhoto) {
    const parts = [
      note,
      NEW_PORTRAIT_NO,
      overrides.clothes ? '' : clothesNew,
      overrides.background ? '' : background.describeNo,
      ...input.retouchFragments,
    ];
    return { prompt: parts.filter(Boolean).join(', '), priorityNote: note };
  }

  const choices = [
    overrides.clothes ? '' : clothesEdit,
    overrides.background ? '' : background.editNo,
  ].filter(Boolean);
  const nothingElse =
    !note &&
    input.retouchFragments.length === 0 &&
    clothes.id === KEEP_CLOTHES &&
    background.id === AUTO_BACKGROUND;
  const optimize = input.optimize || nothingElse;

  // Valgene står i den prioriterte beskjeden, så de ikke taper mot standardteksten.
  const priorityNote = [note, ...choices, optimize ? OPTIMAL_LINKEDIN_NOTE : '']
    .filter(Boolean)
    .join(', ');
  return {
    prompt: [priorityNote, ...input.retouchFragments].filter(Boolean).join(', '),
    priorityNote,
  };
}
