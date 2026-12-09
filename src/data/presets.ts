import { executeStudioGraph } from '@agents/studio-graph/executeStudioGraph';
import { StudioImageItem } from '../types/studio';

interface RawPresetDef {
  id: string;
  title: string;
  promptNo: string;
  imageUrl: string;
  genre: StudioImageItem['genre'];
  qualityTier: StudioImageItem['qualityTier'];
  aspectRatio: StudioImageItem['aspectRatio'];
  lens: StudioImageItem['lens'];
  lighting: StudioImageItem['lighting'];
  seed: number;
}

const RAW_PRESETS: RawPresetDef[] = [
  {
    id: 'preset-nordic-portrait',
    title: 'Nordisk vindusportrett i regnvær',
    promptNo:
      'Nærbilde portrett av en ung kvinne i mørk ullgenser ved et regnvått vindu i mykt kveldslys, naturlige fregner og skarpt blikk',
    imageUrl: '/showcase/nordic-portrait.jpg',
    genre: 'portrait',
    qualityTier: 'studio_hd',
    aspectRatio: '16:9',
    lens: '85mm-f1.4',
    lighting: 'nordic-overcast',
    seed: 482910,
  },
  {
    id: 'preset-trollstigen-car',
    title: 'Rød el-sportsbil langs norsk fjord',
    promptNo:
      'En rød sportsbil på svingete våt fjellvei ved en dramatisk norsk fjord i skumring med tåke og fossefall i bakgrunnen',
    imageUrl: '/showcase/trollstigen-car.jpg',
    genre: 'photorealism',
    qualityTier: 'studio_hd',
    aspectRatio: '16:9',
    lens: '35mm-f2',
    lighting: 'blue-hour',
    seed: 719402,
  },
  {
    id: 'preset-luxury-product',
    title: 'Nordisk parfyme – Kommersielt studiofoto',
    promptNo:
      'Nærbilde av minimalistisk mørk parfymeflaske med messingkork på våt skiferstein med vanndråper og barnål i dramatisk studiolys',
    imageUrl: '/showcase/luxury-product.jpg',
    genre: 'product',
    qualityTier: 'studio_hd',
    aspectRatio: '16:9',
    lens: '100mm-macro',
    lighting: 'studio-softbox',
    seed: 330184,
  },
  {
    id: 'preset-nordic-architecture',
    title: 'Moderne skandinavisk tømmerhytte i blåtime',
    promptNo:
      'Moderne arkitektonisk norsk hytte i brent tre og store glassflater på snødekt fjellkam i blåtime med varm glød innenfra',
    imageUrl: '/showcase/nordic-architecture.jpg',
    genre: 'architecture',
    qualityTier: 'master_4k',
    aspectRatio: '16:9',
    lens: '24mm-wide',
    lighting: 'blue-hour',
    seed: 904512,
  },
  {
    id: 'preset-stylized-3d-fox',
    title: 'Eventyrlig fjellrev i 3D animasjonsstil',
    promptNo:
      'Liten nysgjerrig fjellrev med skjerf og messingkompass på mosekledde steiner i magisk nordisk skog med lysende ildfluer',
    imageUrl: '/showcase/stylized-3d-fox.jpg',
    genre: 'stylized3d',
    qualityTier: 'studio_hd',
    aspectRatio: '16:9',
    lens: '50mm-leica',
    lighting: 'golden-hour',
    seed: 615209,
  },
  {
    id: 'preset-watercolor-lofoten',
    title: 'Lofoten rorbuer – Akvarell & tusj',
    promptNo:
      'Akvarell og fin tusj-illustrasjon av røde rorbuer i Lofoten på påler over turkis arktisk vann med snødekte fjell bak',
    imageUrl: '/showcase/nordic-watercolor-art.jpg',
    genre: 'illustration',
    qualityTier: 'draft',
    aspectRatio: '16:9',
    lens: 'auto',
    lighting: 'nordic-overcast',
    seed: 229841,
  },
  {
    id: 'preset-cyber-anime',
    title: 'Nordlys over futuristisk havneby – Kino-Anime',
    promptNo:
      'Kino-anime nøkkelbilde av en reisende på et vått tak med utsikt over en lysende havneby under mektig nordlys på nattehimmelen',
    imageUrl: '/showcase/cyber-anime.jpg',
    genre: 'anime',
    qualityTier: 'studio_hd',
    aspectRatio: '16:9',
    lens: '35mm-f2',
    lighting: 'cinema-noir',
    seed: 845120,
  },
  {
    id: 'preset-brand-emblem',
    title: 'NORDKAPP ROASTERS – Grafisk merkevare & logo',
    promptNo:
      'Minimalistisk logo og plakat i gull og mørk skifer for kaffebrenneri med geometrisk fjell-emblem med teksten "NORDKAPP ROASTERS"',
    imageUrl: '/showcase/brand-emblem.jpg',
    genre: 'design_logo',
    qualityTier: 'studio_hd',
    aspectRatio: '16:9',
    lens: 'auto',
    lighting: 'studio-softbox',
    seed: 551908,
  },
];

export const SHOWCASE_PRESETS: StudioImageItem[] = RAW_PRESETS.map((item, idx) => {
  const trace = executeStudioGraph({
    prompt: item.promptNo,
    genre: item.genre,
    qualityTier: item.qualityTier,
    aspectRatio: item.aspectRatio,
    lens: item.lens,
    lighting: item.lighting,
    magicPrompt: true,
    seed: item.seed,
    creativity: 4.5,
    batchCount: 1,
  });

  return {
    id: item.id,
    title: item.title,
    promptNo: item.promptNo,
    masterPrompt: trace.masterPrompt,
    negativePrompt: trace.compiledNegativePrompt,
    imageUrl: item.imageUrl,
    genre: item.genre,
    qualityTier: item.qualityTier,
    aspectRatio: item.aspectRatio,
    width: trace.resolvedWidth,
    height: trace.resolvedHeight,
    lens: item.lens,
    lighting: item.lighting,
    seed: item.seed,
    costNok: trace.estimatedCostNok,
    costOre: trace.estimatedCostOre,
    modelLabel: trace.selectedModelLabel,
    providerUsed: 'FLUX Studio Showcase',
    createdAt: new Date(Date.now() - (idx + 1) * 3600_000).toISOString(),
    isFavorite: idx < 3,
    isShowcasePreset: true,
    upscaled4k: item.qualityTier === 'master_4k',
    graphTrace: trace,
  };
});

export const QUICK_PROMPT_IDEAS: Array<{
  label: string;
  prompt: string;
  genre: StudioImageItem['genre'];
}> = [
  {
    label: 'Fotorealistisk portrett',
    prompt:
      'Portrett av en eldre fisker i gul oljehyre på en trebåt i Lofoten i dramatisk morgenlys, ekte værbitt hudtekstur',
    genre: 'portrait',
  },
  {
    label: 'Mat- & kaféfoto',
    prompt:
      'Nærbilde av nybakt kanelbolle med perlesukker på et rustikt trebord ved siden av en dampende kaffekopp i varmt morgensollys',
    genre: 'product',
  },
  {
    label: 'Nordlys & natur',
    prompt:
      'Speilblank norsk fjord omgitt av snødekte fjelltopper under intenst grønt og fiolett nordlys, lang lukkertid',
    genre: 'landscape',
  },
  {
    label: '3D karakter',
    prompt:
      'Søt liten robot-gartner i børstet kobber som vanner en lysende bonsai-plante på et koselig verksted, Pixar 3D-stil',
    genre: 'stylized3d',
  },
  {
    label: 'Logo med tekst',
    prompt:
      'Minimalistisk logo i skandinavisk stil med et stilisert kompass og fjell med teksten "FJORD STUDIO" på mørk bakgrunn',
    genre: 'design_logo',
  },
];
