import type { AspectRatioId, GenreId, ImageModelId, QualityTierId, SpecialistModelId } from '../types';

/**
 * Én felles kilde for modellvelgeren, prisvisningen og serverkallet.
 * Pris og regler er hentet fra leverandørenes sider på datoen under.
 */
export const IMAGE_MODELS_CHECKED_AT = '2026-12-24';
/** Norges Bank 23.12.2026: 9,95. Rundet opp så anslaget ikke blir for lavt. */
export const USD_TO_NOK = 10;

export type PaidImageModelId = Exclude<ImageModelId, 'auto' | 'flux_free'>;

export interface ImageModelVariant {
  id: string;
  label: string;
  usd: number;
}

export interface ImageModelSpec {
  id: Exclude<ImageModelId, 'auto'>;
  name: string;
  maker: string;
  tagline: string;
  /** Når du bør velge modellen. Vises i steget «Velg modell». */
  chooseWhen: string;
  /** Egen tekst når oppgaven er å endre et bilde. */
  chooseWhenEditing?: string;
  bestFor: string[];
  weakerAt: string[];
  /** Hva som skiller innholdsreglene fra fellesreglene i COMMON_CONTENT_RULES. */
  contentNote: string;
  text: 'svak' | 'god' | 'svært god';
  supportsOwnPhoto: boolean;
  requiresOwnPhoto?: boolean;
  /** Om samme seed kan gi samme bilde igjen. */
  supportsSeed: boolean;
  maxSizeLabel: string;
  speedLabel: string;
  /** Tom for gratis. Første variant er standard. */
  variants: ImageModelVariant[];
  sources: Array<{ label: string; url: string }>;
}

export const COMMON_CONTENT_RULES = {
  allowed: [
    'Familiebilder, landskap, interiør, mat, kunst, plakater, kort og illustrasjoner',
    'Oppdiktede personer og scener',
    'Redigering av egne bilder når de som er med, har sagt ja',
  ],
  notAllowed: [
    'Seksuelt innhold, og alt seksuelt eller voldelig med barn',
    'Bilder av ekte personer som villeder, krenker eller utgir seg for å være ekte',
    'Grov vold, hets og ulovlig innhold',
    'Kopier av beskyttede figurer, logoer og verk du ikke har rett til å bruke',
  ],
  note: 'Alle betalte modeller har et automatisk filter som ikke kan slås av her. Filteret kan også stoppe uskyldige bilder. Da får du beskjed og kan omformulere eller velge en annen modell.',
} as const;

const FAL_RULES = {
  label: 'Regler hos fal.ai',
  url: 'https://fal.ai/legal/acceptable-use-policy',
};
const BFL_RULES = {
  label: 'Regler hos Black Forest Labs',
  url: 'https://bfl.ai/legal/usage-policy',
};

export const IMAGE_MODELS: Record<Exclude<ImageModelId, 'auto'>, ImageModelSpec> = {
  flux_free: {
    id: 'flux_free',
    name: 'FLUX.1 schnell',
    maker: 'Black Forest Labs',
    tagline: 'Gratis. Fin til å prøve ut ideer.',
    chooseWhen: 'Prøv ut ideer uten å betale. Tekst, hender og mange personer blir ofte feil.',
    chooseWhenEditing: 'Endrer bildet uten å koste noe. Kan være treg, eller opptatt når mange bruker den.',
    bestFor: ['Raske utkast', 'Enkle motiver, landskap og stemning'],
    weakerAt: [
      'Tekst i bildet blir ofte feil',
      'Hender, mange personer og lange beskrivelser',
      'Delt gratiskø: kan være treg, og en annen gratismodell kan ta over når køen er full',
    ],
    contentNote:
      'Gratistjenestene har egne filtre og regler, og de kan variere. De samme grensene gjelder for deg.',
    text: 'svak',
    supportsOwnPhoto: true,
    supportsSeed: true,
    maxSizeLabel: 'Ca. 1 megapiksel',
    speedLabel: 'Noen sekunder, lenger ved kø',
    variants: [],
    sources: [BFL_RULES],
  },
  flux3: {
    id: 'flux3',
    name: 'FLUX 3',
    maker: 'Black Forest Labs',
    tagline: 'Naturtro bilder med god kontroll på komposisjonen.',
    chooseWhen: 'Når bildet skal se ut som et ekte foto: portrett, natur eller en bestemt komposisjon.',
    chooseWhenEditing: 'Når det endrede bildet fortsatt skal se ut som et ekte foto.',
    bestFor: ['Fotorealisme, portrett og natur', 'Scener der plasseringen betyr noe', 'Endre egne bilder'],
    weakerAt: ['Kan ikke gjenta nøyaktig samme bilde med seed'],
    contentNote:
      'Black Forest Labs krever dokumentert samtykke før ekte personer vises på en intim, nedverdigende eller villedende måte.',
    text: 'god',
    supportsOwnPhoto: true,
    supportsSeed: false,
    maxSizeLabel: 'Ca. 1 megapiksel her',
    speedLabel: 'Ikke oppgitt',
    variants: [{ id: 'standard', label: 'Standard', usd: 0.048 }],
    sources: [
      { label: 'FLUX 3 hos fal.ai', url: 'https://fal.ai/models/blackforestlabs/flux-3/text-to-image' },
      BFL_RULES,
    ],
  },
  nano_banana: {
    id: 'nano_banana',
    name: 'Nano Banana 3',
    maker: 'Google',
    tagline: 'Allsidig, og sterk på å endre egne bilder.',
    chooseWhen: 'Allsidig. Forstår lange beskrivelser og klarer litt tekst. Bruker rundt 20 sekunder.',
    chooseWhenEditing: 'Når du vil endre flere ting samtidig. Forstår vanlige ord og lange beskrivelser.',
    bestFor: ['Endre egne bilder med vanlige ord', 'Lange og sammensatte beskrivelser', 'Bilder med litt tekst'],
    weakerAt: ['Bruker rundt 20 sekunder', 'Prisen varierer litt fra bilde til bilde'],
    contentNote:
      'Google forbyr blant annet seksuelt innhold og å utgi seg for å være andre. Kunst og undervisning kan ha unntak.',
    text: 'god',
    supportsOwnPhoto: true,
    supportsSeed: true,
    maxSizeLabel: '2K her',
    speedLabel: 'Ca. 20 sekunder',
    variants: [
      { id: '1k', label: 'Standard (1K)', usd: 0.04 },
      { id: '2k', label: 'Høy oppløsning (2K)', usd: 0.059 },
    ],
    sources: [
      { label: 'Nano Banana 3 hos fal.ai', url: 'https://fal.ai/models/google/nano-banana-3' },
      { label: 'Regler hos Google', url: 'https://policies.google.com/terms/generative-ai/use-policy' },
    ],
  },
  gpt_image: {
    id: 'gpt_image',
    name: 'GPT Image 2.6',
    maker: 'OpenAI',
    tagline: 'God på å følge detaljerte instrukser.',
    chooseWhen: 'Når mange bestemte ting skal være med, eller til infografikk og tegneserier. Er treg.',
    bestFor: ['Mange bestemte ting i samme bilde', 'Infografikk, tegneserier og forklarende bilder'],
    weakerAt: ['Treg, og høy kvalitet kan ta nær ett minutt', 'Kan ikke gjenta nøyaktig samme bilde med seed'],
    contentNote:
      'OpenAI forbyr å bruke ekte personers utseende uten samtykke når bildet kan oppfattes som ekte.',
    text: 'svært god',
    supportsOwnPhoto: false,
    supportsSeed: false,
    maxSizeLabel: 'Ca. 2 megapiksler her',
    speedLabel: 'Ca. 40 sekunder',
    variants: [
      { id: 'low', label: 'Enkel kvalitet', usd: 0.025 },
      { id: 'high', label: 'Høy kvalitet', usd: 0.055 },
    ],
    sources: [
      { label: 'GPT Image 2.6 hos fal.ai', url: 'https://fal.ai/models/openai/gpt-image-2.6/flare/text-to-image' },
      { label: 'Regler hos OpenAI', url: 'https://openai.com/policies/usage-policies/' },
    ],
  },
  ideogram: {
    id: 'ideogram',
    name: 'Ideogram 4.6',
    maker: 'Ideogram',
    tagline: 'Førstevalget når bildet skal ha tekst.',
    chooseWhen: 'Når bildet skal ha tekst: plakat, invitasjon, kort eller skilt. Se over æ, ø og å.',
    bestFor: ['Plakater, invitasjoner, kort og skilt', 'Overskrifter og lengre tekst i bildet'],
    weakerAt: ['Kan ikke endre egne bilder her', 'Se over norsk tekst og æ, ø og å før du skriver ut'],
    contentNote: 'Følger fal.ai sine regler og filter.',
    text: 'svært god',
    supportsOwnPhoto: false,
    supportsSeed: true,
    maxSizeLabel: 'Ca. 2 megapiksler her',
    speedLabel: 'Ikke oppgitt',
    variants: [
      { id: 'medium', label: 'Standard', usd: 0.06 },
      { id: 'low', label: 'Enkel kvalitet', usd: 0.03 },
      { id: 'high', label: 'Høy kvalitet', usd: 0.1 },
    ],
    sources: [{ label: 'Ideogram 4.6 hos fal.ai', url: 'https://fal.ai/models/ideogram/v4.6' }, FAL_RULES],
  },
  recraft: {
    id: 'recraft',
    name: 'Recraft V4.1',
    maker: 'Recraft',
    tagline: 'Laget for logo, ikoner og ren grafikk.',
    chooseWhen: 'Når du trenger en logo, et ikon eller en enkel tegning med rene farger.',
    bestFor: ['Logoer, ikoner og merker', 'Flate illustrasjoner med rene farger'],
    weakerAt: ['Kan ikke endre egne bilder her', 'Leverer et vanlig bilde her, ikke en vektorfil'],
    contentNote: 'Følger fal.ai sine regler og filter. Ikke bruk andres varemerker i egen logo.',
    text: 'god',
    supportsOwnPhoto: false,
    supportsSeed: false,
    maxSizeLabel: 'Ca. 1 megapiksel',
    speedLabel: 'Ikke oppgitt',
    variants: [{ id: 'standard', label: 'Standard', usd: 0.035 }],
    sources: [
      { label: 'Recraft V4.1 hos fal.ai', url: 'https://fal.ai/models/fal-ai/recraft/v4.1/text-to-image' },
      FAL_RULES,
    ],
  },
  seedream: {
    id: 'seedream',
    name: 'Seedream 5.5',
    maker: 'ByteDance',
    tagline: 'Mange piksler for pengene.',
    chooseWhen: 'Når bildet skal være stort nok til utskrift, uten å koste mye.',
    bestFor: ['Store bilder til utskrift', 'Foto og illustrasjon til lav pris'],
    weakerAt: ['Kan ikke endre egne bilder her', 'Kan ikke gjenta nøyaktig samme bilde med seed'],
    contentNote: 'Følger fal.ai sine regler og filter.',
    text: 'god',
    supportsOwnPhoto: false,
    supportsSeed: false,
    maxSizeLabel: 'Ca. 4 megapiksler her',
    speedLabel: 'Ikke oppgitt',
    variants: [
      { id: 'standard', label: 'Standard (2 MP)', usd: 0.03 },
      { id: 'large', label: 'Stor (4 MP)', usd: 0.0525 },
    ],
    sources: [
      { label: 'Seedream 5.5 hos fal.ai', url: 'https://fal.ai/models/bytedance/seedream/v5.5/text-to-image' },
      FAL_RULES,
    ],
  },
  kontext: {
    id: 'kontext',
    name: 'FLUX.1 Kontext pro',
    maker: 'Black Forest Labs',
    tagline: 'Endrer bildet ditt og lar resten være i fred.',
    chooseWhen: 'Når én ting skal endres, som bakgrunn, klær eller lys, og ansiktet skal være likt.',
    bestFor: ['Bytte bakgrunn, klær eller lys', 'Beholde ansiktet i et portrett'],
    weakerAt: ['Virker bare med et opplastet bilde', 'Eldre modell enn Nano Banana 3 og FLUX 3'],
    contentNote:
      'Black Forest Labs krever dokumentert samtykke før ekte personer vises på en intim, nedverdigende eller villedende måte.',
    text: 'god',
    supportsOwnPhoto: true,
    requiresOwnPhoto: true,
    supportsSeed: true,
    maxSizeLabel: 'Ca. 1 megapiksel',
    speedLabel: 'Ikke oppgitt',
    variants: [{ id: 'standard', label: 'Standard', usd: 0.04 }],
    sources: [
      { label: 'Kontext hos fal.ai', url: 'https://fal.ai/models/fal-ai/flux-pro/kontext' },
      BFL_RULES,
    ],
  },
};

export const IMAGE_MODEL_ORDER: Array<Exclude<ImageModelId, 'auto'>> = [
  'flux_free',
  'flux3',
  'nano_banana',
  'gpt_image',
  'ideogram',
  'recraft',
  'seedream',
  'kontext',
];

/** Modellene som passer til oppgaven: å endre et eget bilde, eller å lage et nytt. */
export function imageModelsFor(hasOwnPhoto: boolean): Array<Exclude<ImageModelId, 'auto'>> {
  return IMAGE_MODEL_ORDER.filter((id) =>
    hasOwnPhoto ? IMAGE_MODELS[id].supportsOwnPhoto : !IMAGE_MODELS[id].requiresOwnPhoto
  );
}

/** Kort råd om når modellen passer, tilpasset oppgaven. */
export function imageModelAdvice(id: ImageModelId, hasOwnPhoto: boolean): string {
  if (id === 'auto') return 'Er du usikker, velg denne. Appen finner en modell som passer.';
  const { chooseWhen, chooseWhenEditing } = IMAGE_MODELS[id];
  return (hasOwnPhoto && chooseWhenEditing) || chooseWhen;
}

export function isImageModelId(value: unknown): value is ImageModelId {
  return value === 'auto' || (typeof value === 'string' && Object.hasOwn(IMAGE_MODELS, value));
}

export function isPaidImageModel(id: ImageModelId | undefined): id is PaidImageModelId {
  return isImageModelId(id) && id !== 'auto' && id !== 'flux_free';
}

/** Eldre oppskrifter og bilder bruker disse navnene. De er forslag, ikke brukerens valg. */
const SPECIALIST_TO_MODEL: Partial<Record<SpecialistModelId, PaidImageModelId>> = {
  ideogram_text: 'ideogram',
  recraft_vector: 'recraft',
  gpt_image: 'gpt_image',
  imagen3: 'nano_banana',
  flux_kontext_edit: 'kontext',
};

export function modelForSpecialist(id: SpecialistModelId | undefined): PaidImageModelId | null {
  return (id && SPECIALIST_TO_MODEL[id]) || null;
}

/** Modellen «Automatisk» bruker på betalte nivåer når motivet trenger en spesialist. */
export function autoModelFor(req: {
  qualityTier: QualityTierId;
  specialistModel?: SpecialistModelId;
  genre: GenreId;
  hasQuotedText: boolean;
}): PaidImageModelId | null {
  if (req.qualityTier === 'free') return null;
  const suggested = modelForSpecialist(req.specialistModel);
  if (suggested) return suggested;
  const isOpen = !req.specialistModel || req.specialistModel === 'auto';
  return isOpen && (req.genre === 'design_logo' || req.hasQuotedText) ? 'ideogram' : null;
}

export function getImageModelVariant(id: PaidImageModelId, variantId?: string): ImageModelVariant {
  const { variants } = IMAGE_MODELS[id];
  return variants.find((v) => v.id === variantId) ?? variants[0];
}

export function usdToOre(usd: number): number {
  return Math.round(usd * USD_TO_NOK * 100);
}

export function getImageModelCostOre(id: Exclude<ImageModelId, 'auto'>, variantId?: string): number {
  return isPaidImageModel(id) ? usdToOre(getImageModelVariant(id, variantId).usd) : 0;
}

export function formatOre(ore: number): string {
  if (ore === 0) return '0 kr';
  return ore < 100 ? `${ore} øre` : `${(ore / 100).toFixed(2).replace('.', ',')} kr`;
}

/** Eksplisitt modellvalg bestemmer om kjøringen er gratis, uansett kvalitetsnivå i skjemaet. */
export function tierForImageModel(id: ImageModelId | undefined, tier: QualityTierId): QualityTierId {
  if (id === 'flux_free') return 'free';
  if (isPaidImageModel(id)) return 'studio_hd';
  return tier;
}

export type ImageModelBlock = 'needs_key' | 'no_own_photo' | 'needs_own_photo';

export function getImageModelBlock(
  id: ImageModelId | undefined,
  ctx: { hasFalKey: boolean; hasOwnPhoto: boolean }
): ImageModelBlock | null {
  if (!id || id === 'auto') return null;
  const spec = IMAGE_MODELS[id];
  if (ctx.hasOwnPhoto && !spec.supportsOwnPhoto) return 'no_own_photo';
  if (!ctx.hasOwnPhoto && spec.requiresOwnPhoto) return 'needs_own_photo';
  if (isPaidImageModel(id) && !ctx.hasFalKey) return 'needs_key';
  return null;
}

export interface FalModelCallInput {
  prompt: string;
  width: number;
  height: number;
  aspectRatio: AspectRatioId;
  seed: number;
  referenceImageUrl?: string | null;
}

function scaledSize(input: FalModelCallInput, factor: number, step: number) {
  const snap = (n: number) => Math.round((n * factor) / step) * step;
  return { width: snap(input.width), height: snap(input.height) };
}

/** Bygger nøyaktig ett kall til den valgte modellen. */
export function buildFalModelCall(
  id: PaidImageModelId,
  variantId: string | undefined,
  input: FalModelCallInput
): { endpoint: string; body: Record<string, unknown> } {
  const spec = IMAGE_MODELS[id];
  const variant = getImageModelVariant(id, variantId).id;
  const { prompt, seed, aspectRatio, referenceImageUrl } = input;
  if (referenceImageUrl && !spec.supportsOwnPhoto) {
    throw new Error(`${spec.name} kan ikke endre egne bilder her. Fjern bildet eller velg en annen modell.`);
  }
  if (!referenceImageUrl && spec.requiresOwnPhoto) {
    throw new Error(`${spec.name} trenger et opplastet bilde å endre.`);
  }

  switch (id) {
    case 'flux3':
      return referenceImageUrl
        ? {
            endpoint: 'blackforestlabs/flux-3/edit-image',
            body: { prompt, image_urls: [referenceImageUrl], aspect_ratio: 'auto', resolution: '1k', output_format: 'jpeg' },
          }
        : {
            endpoint: 'blackforestlabs/flux-3/text-to-image',
            body: { prompt, aspect_ratio: aspectRatio, resolution: '1k', output_format: 'jpeg' },
          };
    case 'nano_banana': {
      const common = { prompt, seed, resolution: variant === '2k' ? '2K' : '1K', output_format: 'jpeg', num_images: 1 };
      return referenceImageUrl
        ? {
            endpoint: 'google/nano-banana-3/edit',
            body: { ...common, image_urls: [referenceImageUrl], aspect_ratio: 'auto' },
          }
        : { endpoint: 'google/nano-banana-3', body: { ...common, aspect_ratio: aspectRatio } };
    }
    case 'gpt_image':
      return {
        endpoint: 'openai/gpt-image-2.6/flare/text-to-image',
        body: {
          prompt,
          image_size: scaledSize(input, variant === 'high' ? 1.5 : 1, 16),
          quality: variant,
          output_format: 'jpeg',
        },
      };
    case 'ideogram':
      return {
        endpoint: 'ideogram/v4.6',
        body: { prompt, seed, image_size: scaledSize(input, 1.5, 32), quality: variant, num_images: 1 },
      };
    case 'recraft':
      return {
        endpoint: 'fal-ai/recraft/v4.1/text-to-image',
        body: { prompt, image_size: scaledSize(input, 1, 32) },
      };
    case 'seedream':
      return {
        endpoint: 'bytedance/seedream/v5.5/text-to-image',
        body: {
          prompt,
          image_size: scaledSize(input, variant === 'large' ? 2 : 1.5, 32),
          output_format: 'jpeg',
          watermark: false,
        },
      };
    case 'kontext':
      return {
        endpoint: 'fal-ai/flux-pro/kontext',
        body: { prompt, seed, image_url: referenceImageUrl },
      };
  }
}
