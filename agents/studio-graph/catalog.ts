import {
  AspectRatioId,
  GenreId,
  LensPresetId,
  LightingPresetId,
  QualityTierId,
} from '../types';

export interface GenreSpec {
  id: GenreId;
  label: string;
  shortLabel: string;
  tagline: string;
  isPhotographic: boolean;
  positiveTokens: string[];
  negativeTokens: string[];
  defaultLens: LensPresetId;
  defaultLighting: LightingPresetId;
  recommendedLut: string;
  accentColor: string;
}

export const GENRES: Record<GenreId, GenreSpec> = {
  photorealism: {
    id: 'photorealism',
    label: 'Fotorealisme Master',
    shortLabel: 'Fotorealisme',
    tagline: 'Uskillelig fra ekte fullformat-kamera',
    isPhotographic: true,
    positiveTokens: [
      'ultra-photorealistic raw photograph',
      'authentic optical physics',
      'micro-surface texture',
      'natural dynamic range',
      'subtle film grain',
      'shot on Hasselblad X2D 100C',
    ],
    negativeTokens: [
      'cgi',
      '3d render',
      'plastic skin',
      'oversaturated',
      'airbrushed',
      'artificial HDR halo',
      'cartoon',
      'painting',
      'watermark',
    ],
    defaultLens: '50mm-leica',
    defaultLighting: 'golden-hour',
    recommendedLut: 'portra-400',
    accentColor: '#6366F1',
  },
  portrait: {
    id: 'portrait',
    label: 'Portrett & Mote',
    shortLabel: 'Portrett',
    tagline: 'Ekte hudtekstur, blikkfang og optisk bokeh',
    isPhotographic: true,
    positiveTokens: [
      'editorial portrait photography',
      'authentic natural skin pores and fine vellus hair',
      'expressive eyes with natural catchlights',
      'shot on Leica SL2-S',
      'creamy optical bokeh',
      'Kodak Portra 400 color science',
    ],
    negativeTokens: [
      'wax figure',
      'plastic smooth skin',
      'asymmetrical eyes',
      'deformed hands',
      'extra fingers',
      'uncanny valley',
      'heavy makeup filter',
    ],
    defaultLens: '85mm-f1.4',
    defaultLighting: 'nordic-overcast',
    recommendedLut: 'portra-400',
    accentColor: '#EC4899',
  },
  landscape: {
    id: 'landscape',
    label: 'Natur & Landskap',
    shortLabel: 'Landskap',
    tagline: 'Nordisk lys, atmosfærisk dybde og vær',
    isPhotographic: true,
    positiveTokens: [
      'award-winning National Geographic landscape photograph',
      'atmospheric perspective',
      'volumetric mist and weather realism',
      'crisp foreground-to-infinity sharpness',
      'medium format Phase One IQ4 150MP',
    ],
    negativeTokens: [
      'oversharpened',
      'fake neon sky',
      'flat lighting',
      'blurry horizon',
      'digital painting',
    ],
    defaultLens: '24mm-wide',
    defaultLighting: 'blue-hour',
    recommendedLut: 'nordic-mist',
    accentColor: '#10B981',
  },
  product: {
    id: 'product',
    label: 'Produkt & Reklame',
    shortLabel: 'Produkt',
    tagline: 'Studiofoto for nettbutikk, mat og kampanje',
    isPhotographic: true,
    positiveTokens: [
      'high-end commercial studio product photography',
      'precision specular highlights',
      'tactile material reflections',
      'clean editorial composition',
      'luxury campaign aesthetic',
    ],
    negativeTokens: [
      'cluttered background',
      'messy shadows',
      'amateur flash',
      'distorted packaging',
      'low resolution',
    ],
    defaultLens: '100mm-macro',
    defaultLighting: 'studio-softbox',
    recommendedLut: 'crisp-commercial',
    accentColor: '#F59E0B',
  },
  architecture: {
    id: 'architecture',
    label: 'Arkitektur & Interiør',
    shortLabel: 'Arkitektur',
    tagline: 'Skandinavisk romfølelse og rette linjer',
    isPhotographic: true,
    positiveTokens: [
      'Architectural Digest editorial photography',
      'corrected vertical lines with tilt-shift optics',
      'tactile timber concrete and glass materials',
      'balanced interior warm glow and exterior ambient light',
    ],
    negativeTokens: [
      'warped perspective',
      'crooked walls',
      'fisheye distortion',
      'cluttered furniture',
    ],
    defaultLens: '24mm-wide',
    defaultLighting: 'blue-hour',
    recommendedLut: 'nordic-mist',
    accentColor: '#06B6D4',
  },
  illustration: {
    id: 'illustration',
    label: 'Kunst & Illustrasjon',
    shortLabel: 'Kunst/Maleri',
    tagline: 'Akvarell, oljemaleri og redaksjonell kunst',
    isPhotographic: false,
    positiveTokens: [
      'museum-grade fine art illustration',
      'tactile cold-press cotton paper and expressive brushwork',
      'rich pigment granulation',
      'masterful color harmony and focal composition',
    ],
    negativeTokens: [
      'photographic snapshot',
      'cheap clip-art',
      'muddy colors',
      'pixelated edges',
      'watermark',
    ],
    defaultLens: 'auto',
    defaultLighting: 'golden-hour',
    recommendedLut: 'warm-atelier',
    accentColor: '#A855F7',
  },
  stylized3d: {
    id: 'stylized3d',
    label: '3D, Spill & Pixar',
    shortLabel: '3D & Spill',
    tagline: 'Karakterdesign, Octane og animasjonsfilm',
    isPhotographic: false,
    positiveTokens: [
      'feature-film quality 3D stylized render',
      'Pixar and Unreal Engine 5 path-traced global illumination',
      'subsurface scattering on organic materials',
      'tactile miniature craftsmanship',
      'cinematic volumetric depth',
    ],
    negativeTokens: [
      'low-poly',
      'flat mobile game textures',
      'jagged aliasing',
      'unlit shaders',
    ],
    defaultLens: '50mm-leica',
    defaultLighting: 'golden-hour',
    recommendedLut: 'vivid-cinema',
    accentColor: '#3B82F6',
  },
  anime: {
    id: 'anime',
    label: 'Anime & Konsept',
    shortLabel: 'Anime',
    tagline: 'Kino-anime, manga og sci-fi konseptkunst',
    isPhotographic: false,
    positiveTokens: [
      'masterpiece theatrical anime key visual',
      'Makoto Shinkai and Studio Ghibli inspired atmospheric background art',
      'crisp expressive linework',
      'luminous painterly sky and dramatic light rays',
    ],
    negativeTokens: [
      'western 3d CGI',
      'blurry lineart',
      'anatomical distortion',
      'generic sketch',
    ],
    defaultLens: '35mm-f2',
    defaultLighting: 'cinema-noir',
    recommendedLut: 'vivid-cinema',
    accentColor: '#F43F5E',
  },
  design_logo: {
    id: 'design_logo',
    label: 'Logo, Plakat & Tekst',
    shortLabel: 'Logo & Tekst',
    tagline: 'Grafisk design, emblemer og skarp typografi',
    isPhotographic: false,
    positiveTokens: [
      'award-winning Scandinavian graphic design',
      'Swiss modernist grid precision',
      'razor-sharp vector geometry and clean kerning',
      'high-contrast balanced negative space',
    ],
    negativeTokens: [
      'garbled gibberish text',
      'misspelled letters',
      'messy gradients',
      'busy background clutter',
      'blurry edges',
    ],
    defaultLens: 'auto',
    defaultLighting: 'studio-softbox',
    recommendedLut: 'crisp-commercial',
    accentColor: '#EAB308',
  },
};

export interface LensSpec {
  id: LensPresetId;
  label: string;
  focalBadge: string;
  description: string;
  promptFragment: string;
}

export const LENSES: Record<LensPresetId, LensSpec> = {
  auto: {
    id: 'auto',
    label: 'AI-Regissør Auto',
    focalBadge: 'AUTO',
    description: 'Agenten velger optimal optikk for motivet',
    promptFragment: 'optimal focal length and balanced composition',
  },
  '85mm-f1.4': {
    id: '85mm-f1.4',
    label: 'Portrett & Bokeh',
    focalBadge: '85mm f/1.4',
    description: 'Myk uskarp bakgrunn og flatterende ansiktsproporsjoner',
    promptFragment: 'shot on 85mm prime lens at f/1.4, shallow depth of field, creamy background separation',
  },
  '35mm-f2': {
    id: '35mm-f2',
    label: 'Kino & Gatefoto',
    focalBadge: '35mm f/2.0',
    description: 'Naturlig fortellende perspektiv med miljø rundt motivet',
    promptFragment: 'shot on 35mm Summicron f/2.0 lens, cinematic environmental framing',
  },
  '24mm-wide': {
    id: '24mm-wide',
    label: 'Vidvinkel & Natur',
    focalBadge: '24mm f/2.8',
    description: 'Storslått dybde for landskap, fjorder og arkitektur',
    promptFragment: 'shot on 24mm wide-angle f/2.8 lens, expansive depth and crisp edge-to-edge clarity',
  },
  '100mm-macro': {
    id: '100mm-macro',
    label: 'Makro & Produkt',
    focalBadge: '100mm Macro',
    description: 'Ekstrem detaljskarphet i vanndråper, stoff, mat og glass',
    promptFragment: 'shot on 100mm f/2.8 macro lens, microscopic material detail and crisp specular highlights',
  },
  '50mm-leica': {
    id: '50mm-leica',
    label: 'Klassisk Menneskeøye',
    focalBadge: '50mm f/1.4',
    description: 'Autentisk, tidløs perspektivgjengivelse uten forvrengning',
    promptFragment: 'shot on 50mm Leica Summilux f/1.4 lens, natural human-eye perspective',
  },
};

export interface LightingSpec {
  id: LightingPresetId;
  label: string;
  description: string;
  promptFragment: string;
}

export const LIGHTING_PRESETS: Record<LightingPresetId, LightingSpec> = {
  auto: {
    id: 'auto',
    label: 'Naturlig tilpasset',
    description: 'Tilpasser lyset etter motiv og stemning',
    promptFragment: 'physically accurate natural lighting',
  },
  'golden-hour': {
    id: 'golden-hour',
    label: 'Gyllen time',
    description: 'Lav, varm kveldssol med lange myke skygger',
    promptFragment: 'warm golden hour sunlight at low angle, soft directional rim light, atmospheric warmth',
  },
  'nordic-overcast': {
    id: 'nordic-overcast',
    label: 'Nordisk dagslys',
    description: 'Diffust, kjølig og ekstremt flatterende vindus-/skylys',
    promptFragment: 'soft diffused Scandinavian overcast daylight, gentle tonal roll-off, authentic natural shadows',
  },
  'studio-softbox': {
    id: 'studio-softbox',
    label: 'Proff Studiolys',
    description: 'Tre-punkts Profoto softboks med presis kantbelysning',
    promptFragment: 'three-point Profoto studio softbox lighting, crisp rim light separation, controlled reflections',
  },
  'cinema-noir': {
    id: 'cinema-noir',
    label: 'Dramatisk Kinolys',
    description: 'Dyp chiaroscuro-kontrast og stemningsfulle lyskjegler',
    promptFragment: 'dramatic Roger Deakins inspired cinematic lighting, volumetric light beams, deep rich shadows',
  },
  'blue-hour': {
    id: 'blue-hour',
    label: 'Blåtime & Glød',
    description: 'Dyp arktisk skumring kombinert med varme lyskilder',
    promptFragment: 'arctic twilight blue hour ambiance contrasted with warm tungsten accent glow',
  },
};

export interface AspectRatioSpec {
  id: AspectRatioId;
  label: string;
  useCase: string;
  width: number;
  height: number;
  ratioCss: string;
}

export const ASPECT_RATIOS: Record<AspectRatioId, AspectRatioSpec> = {
  '1:1': {
    id: '1:1',
    label: '1:1',
    useCase: 'Kvadrat · Instagram',
    width: 1024,
    height: 1024,
    ratioCss: '1 / 1',
  },
  '16:9': {
    id: '16:9',
    label: '16:9',
    useCase: 'Bredformat · PC / Kino',
    width: 1344,
    height: 768,
    ratioCss: '16 / 9',
  },
  '9:16': {
    id: '9:16',
    label: '9:16',
    useCase: 'Vertikal · Mobil / Story',
    width: 768,
    height: 1344,
    ratioCss: '9 / 16',
  },
  '4:5': {
    id: '4:5',
    label: '4:5',
    useCase: 'Portrett · Redaksjonell',
    width: 896,
    height: 1120,
    ratioCss: '4 / 5',
  },
  '3:2': {
    id: '3:2',
    label: '3:2',
    useCase: 'Klassisk Fullformat',
    width: 1216,
    height: 832,
    ratioCss: '3 / 2',
  },
  '21:9': {
    id: '21:9',
    label: '21:9',
    useCase: 'Ultrabred Kino',
    width: 1536,
    height: 640,
    ratioCss: '21 / 9',
  },
};

export interface QualityTierSpec {
  id: QualityTierId;
  label: string;
  badge: string;
  costNok: number;
  costOre: number;
  speedEstimate: string;
  modelId: string;
  modelLabel: string;
  description: string;
  upscaleIncluded: boolean;
}

export const QUALITY_TIERS: Record<QualityTierId, QualityTierSpec> = {
  free: {
    id: 'free',
    label: 'Gratis Studio',
    badge: '0 kr',
    costNok: 0,
    costOre: 0,
    speedEstimate: '~3–5 sek',
    modelId: 'flux-free-cloud',
    modelLabel: 'FLUX Cloud (Gratis)',
    description: 'Fungerer umiddelbart uten API-nøkkel eller kort. Perfekt for fri utforskning.',
    upscaleIncluded: false,
  },
  draft: {
    id: 'draft',
    label: 'Hurtigutkast',
    badge: '4 øre',
    costNok: 0.04,
    costOre: 4,
    speedEstimate: '~1.1 sek',
    modelId: 'fal-ai/flux/schnell',
    modelLabel: 'FLUX.1 [schnell]',
    description: 'Lynrask testing av komposisjon og idéer – lag 25 utkast for kun 1 krone.',
    upscaleIncluded: false,
  },
  studio_hd: {
    id: 'studio_hd',
    label: 'Studio HD',
    badge: '38 øre',
    costNok: 0.38,
    costOre: 38,
    speedEstimate: '~3.8 sek',
    modelId: 'fal-ai/flux-pro/v1.1',
    modelLabel: 'FLUX 1.1 [pro] HD',
    description: 'Flaggskip-fotorealisme, presis tekstgjengivelse, ekte hudtekstur og dybde.',
    upscaleIncluded: false,
  },
  master_4k: {
    id: 'master_4k',
    label: 'Master 4K',
    badge: '42 øre',
    costNok: 0.42,
    costOre: 42,
    speedEstimate: '~5.2 sek',
    modelId: 'fal-ai/flux-pro/v1.1-ultra',
    modelLabel: 'FLUX 1.1 [pro] + 4K Upscale',
    description: 'Toppmodellen kombinert med høyoppløselig detaljoppskalering klar for trykk.',
    upscaleIncluded: true,
  },
};
