import type { PromptCategoryMeta } from '../../types/promptLibrary';

/**
 * Kategorier i logisk rekkefølge for UI.
 * For å legge til en ny kategori: legg til fil under image/ eller video/,
 * importer den over, legg til i IMAGE_PROMPTS/VIDEO_PROMPTS og legg til
 * én linje her. Ingenting annet trenger å endres.
 */
export const PROMPT_CATEGORIES: PromptCategoryMeta[] = [
  { id: 'portrait', labelNo: 'Portrett', labelEn: 'Portrait', mediaType: 'image' },
  { id: 'product', labelNo: 'Produkt', labelEn: 'Product', mediaType: 'image' },
  { id: 'architecture', labelNo: 'Arkitektur', labelEn: 'Architecture', mediaType: 'image' },
  { id: 'food', labelNo: 'Mat', labelEn: 'Food', mediaType: 'image' },
  { id: 'fashion', labelNo: 'Mote', labelEn: 'Fashion', mediaType: 'image' },
  { id: 'nature', labelNo: 'Natur', labelEn: 'Nature', mediaType: 'image' },
  { id: 'city', labelNo: 'By', labelEn: 'City', mediaType: 'image' },
  { id: 'illustration', labelNo: 'Illustrasjon', labelEn: 'Illustration', mediaType: 'image' },
  { id: 'cinematic', labelNo: 'Kino / film', labelEn: 'Cinematic', mediaType: 'video' },
  { id: 'commercial', labelNo: 'Reklame', labelEn: 'Commercial', mediaType: 'video' },
  { id: 'social', labelNo: 'Sosiale medier', labelEn: 'Social media', mediaType: 'video' },
  { id: 'natureTravel', labelNo: 'Natur & reise', labelEn: 'Nature & travel', mediaType: 'video' },
  { id: 'animation', labelNo: 'Animasjon', labelEn: 'Animation', mediaType: 'video' },
];
