import { StudioRecipe } from '../types/studio';

/**
 * Ferdige profesjonelle oppskrifter (pro graph-oppsett) — alle med fokus på
 * høy kvalitet (Studio HD / Master 4K) og riktig optikk/lys for sjangeren.
 * Disse kan ikke slettes, men brukes som utgangspunkt i Skaperstudio.
 */
export const BUILT_IN_PRO_RECIPES: StudioRecipe[] = [
  {
    id: 'pro-portrait-85mm',
    name: 'Pro Portrett · 85mm f/1.4',
    prompt:
      'Elegant profesjonelt portrett av en selvsikker voksen person, naturlig hudtekstur med porer, myk bokeh, studiofoto med varm kantbelysning',
    negativePrompt: 'karikatur, tegneserie, voksendatabase, voksen, naken',
    genre: 'portrait',
    qualityTier: 'studio_hd',
    aspectRatio: '4:5',
    lens: '85mm-f1.4',
    lighting: 'nordic-overcast',
    specialistModel: 'auto',
    creativity: 4.0,
    isBuiltIn: true,
  },
  {
    id: 'pro-landscape-24mm',
    name: 'Kino-landskap · 24mm Blåtime',
    prompt:
      'Episk nordisk fjordlandskap i arktisk blåtime, dramatisk vær, atmosfærisk dis, krystallklar skarphet fra forgrunn til horisont',
    negativePrompt: 'oversharpened, fake neon sky, flat lighting',
    genre: 'landscape',
    qualityTier: 'studio_hd',
    aspectRatio: '16:9',
    lens: '24mm-wide',
    lighting: 'blue-hour',
    specialistModel: 'auto',
    creativity: 4.5,
    isBuiltIn: true,
  },
  {
    id: 'pro-product-100mm',
    name: 'Produkt · 100mm Makro 4K',
    prompt:
      'Luksuriøs kommersiell produktfoto av en designgjenstand på mørk studio-bakgrunn, presise spekulære høylys, taktilt materiale, ren redaksjonell komposisjon',
    negativePrompt: 'cluttered background, messy shadows, amateur flash',
    genre: 'product',
    qualityTier: 'master_4k',
    aspectRatio: '1:1',
    lens: '100mm-macro',
    lighting: 'studio-softbox',
    specialistModel: 'auto',
    creativity: 3.8,
    isBuiltIn: true,
  },
  {
    id: 'pro-logo-ideogram',
    name: 'Logo / Plakat · Skarp tekst',
    prompt:
      'Skandinavisk grafisk design-emblem for et premium merke, sveitsisk modernistisk rutenett, knivskarpe vektorgeometri, høykontrast negativt rom',
    negativePrompt: 'garbled gibberish text, misspelled letters, messy gradients',
    genre: 'design_logo',
    qualityTier: 'studio_hd',
    aspectRatio: '1:1',
    lens: 'auto',
    lighting: 'studio-softbox',
    specialistModel: 'ideogram_text',
    creativity: 3.5,
    isBuiltIn: true,
  },
];
