import { AspectRatioId, GenreId, LensPresetId, LightingPresetId, QualityTierId } from '@agents/types';

export const GENRE_LABELS: Partial<Record<GenreId, string>> = {
  photorealism: 'Fotorealisme',
  portrait: 'Portrett',
  landscape: 'Landskap',
  product: 'Produkt',
  architecture: 'Arkitektur',
  illustration: 'Kunst',
  stylized3d: '3D',
  anime: 'Anime',
  design_logo: 'Logo',
};

export const LENS_LABELS: Partial<Record<LensPresetId, string>> = {
  auto: 'AI-Regissør Auto',
  '85mm-f1.4': 'Portrett 85mm f/1.4',
  '35mm-f2': 'Kino 35mm f/2',
  '24mm-wide': 'Vidvinkel 24mm',
  '100mm-macro': 'Makro 100mm',
  '50mm-leica': 'Klassisk 50mm',
};

export const LIGHTING_LABELS: Partial<Record<LightingPresetId, string>> = {
  auto: 'Naturlig tilpasset',
  'golden-hour': 'Gyllen time',
  'nordic-overcast': 'Nordisk dagslys',
  'studio-softbox': 'Proff studiolys',
  'cinema-noir': 'Kinolys',
  'blue-hour': 'Blåtime',
};

export const QUALITY_LABELS: Partial<Record<QualityTierId, string>> = {
  free: 'Gratis Studio',
  draft: 'Hurtigutkast',
  studio_hd: 'Studio HD',
  master_4k: 'Master 4K',
};

export const ASPECT_LABELS: Partial<Record<AspectRatioId, string>> = {
  '1:1': 'Kvadrat',
  '16:9': 'Bredformat',
  '9:16': 'Vertikal',
  '4:5': 'Redaksjonell',
  '3:2': 'Fullformat',
  '21:9': 'Ultrabred',
};
