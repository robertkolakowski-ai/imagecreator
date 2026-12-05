/**
 * Unicode-sikker ordgrense-bygger for norsk (håndterer æ, ø, å som ekte bokstaver,
 * i motsetning til ASCII \b i JavaScript).
 */
function nw(pattern: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`, 'giu');
}

export const NORWEGIAN_VISUAL_LEXICON: Array<[RegExp, string]> = [
  // Mennesker & Portrett
  [nw('(en|ei|et)\\s+ung\\s+kvinne'), 'a young Scandinavian woman'],
  [nw('(en|ei)\\s+kvinne'), 'a woman'],
  [nw('en\\s+ung\\s+mann'), 'a young man'],
  [nw('en\\s+eldre\\s+fisker'), 'a weathered elderly fisherman'],
  [nw('eldre\\s+fisker'), 'weathered elderly fisherman'],
  [nw('en\\s+mann'), 'a man'],
  [nw('fisker'), 'fisherman'],
  [nw('barn'), 'child'],
  [nw('portrett\\s+av'), 'intimate editorial portrait of'],
  [nw('nærbilde\\s+av'), 'detailed close-up shot of'],
  [nw('nærbilde'), 'detailed close-up'],
  [nw('fregner'), 'subtle natural freckles'],
  [nw('mørk\\s+ullgenser'), 'dark charcoal chunky Nordic wool sweater'],
  [nw('ullgenser'), 'textured chunky Nordic wool sweater'],
  [nw('gul\\s+oljehyre'), 'heavy yellow maritime oilskin rain jacket'],
  [nw('oljehyre'), 'maritime oilskin rain jacket'],
  [nw('smilende'), 'with a warm authentic smile'],
  [nw('skarpt\\s+blikk'), 'expressive sharp gaze'],

  // Natur, Vær & Norsk Geografi
  [nw('nordlys(et)?'), 'luminous emerald and violet aurora borealis dancing across the night sky'],
  [nw('solnedgang'), 'dramatic golden sunset on the horizon'],
  [nw('soloppgang'), 'crisp misty sunrise'],
  [nw('blåtime'), 'serene arctic blue hour twilight'],
  [nw('skumring'), 'atmospheric dusk twilight'],
  [nw('kveldslys'), 'warm evening light'],
  [nw('morgenlys'), 'crisp golden morning light'],
  [nw('regnvær'), 'atmospheric rainfall with glistening wet surfaces and raindrops'],
  [nw('regnvått\\s+vindu'), 'rain-speckled glass window'],
  [nw('regn'), 'rain with wet reflections'],
  [nw('snøstorm'), 'swirling arctic blizzard snow'],
  [nw('snødekt(e)?'), 'snow-blanketed'],
  [nw('snø'), 'crisp powdery snow'],
  [nw('tåke'), 'drifting low atmospheric mist'],
  [nw('norsk\\s+fjord'), 'dramatic Norwegian fjord surrounded by steep granite cliffs'],
  [nw('fjord(en)?'), 'deep dramatic Norwegian fjord'],
  [nw('fjellvei'), 'winding alpine mountain road'],
  [nw('fjellkam'), 'rugged alpine ridge'],
  [nw('fjell(topper|topp|ene|et)?'), 'rugged alpine mountain peaks'],
  [nw('fossefall'), 'cascading mountain waterfalls'],
  [nw('nordisk\\s+skog'), 'enchanted mossy Nordic pine forest'],
  [nw('skog(en)?'), 'ancient mossy Nordic pine forest'],
  [nw('havneby'), 'atmospheric coastal harbor city'],
  [nw('havet'), 'dark restless North Sea waves'],
  [nw('røde\\s+rorbuer'), 'traditional red wooden fishermen cabins on stilts'],
  [nw('rorbu(er)?'), 'traditional red wooden fishermen cabins on stilts'],
  [nw('hytte'), 'contemporary Nordic timber cabin'],

  // Kjøretøy, Dyr & Objekter
  [nw('(en\\s+)?rød\\s+sportsbil'), 'a sleek crimson electric sports car'],
  [nw('sportsbil'), 'sleek high-performance sports car'],
  [nw('svingete\\s+våt'), 'wet winding'],
  [nw('trebåt'), 'traditional handcrafted wooden boat'],
  [nw('reinsdyr'), 'majestic Nordic reindeer'],
  [nw('fjellrev'), 'curious fluffy arctic fox'],

  // Mat, Produkt & Interiør
  [nw('nybakt\\s+kanelbolle'), 'freshly baked artisanal Scandinavian cinnamon bun'],
  [nw('kanelbolle(r)?'), 'artisanal Scandinavian cinnamon bun'],
  [nw('perlesukker'), 'pearl sugar crystals'],
  [nw('dampende\\s+kaffekopp'), 'steaming ceramic artisan coffee cup'],
  [nw('kaffekopp'), 'ceramic artisan coffee cup'],
  [nw('kaffebrenneri'), 'specialty Nordic coffee roastery'],
  [nw('parfymeflaske'), 'smoked-glass luxury perfume bottle'],
  [nw('messingkork'), 'brushed brass cap'],
  [nw('skiferstein'), 'wet dark slate stone'],
  [nw('vanndråper'), 'fine water droplets'],
  [nw('trebord'), 'rustic weathered oak table'],
  [nw('brent\\s+tre'), 'charred shou sugi ban timber'],
  [nw('glassflater'), 'floor-to-ceiling architectural glass'],
  [nw('varm\\s+glød\\s+innenfra'), 'warm inviting interior tungsten glow'],

  // Kunst, Design & Stilord
  [nw('akvarell'), 'expressive fine-art watercolor'],
  [nw('oljemaleri'), 'rich impasto oil painting'],
  [nw('blyantskisse'), 'detailed graphite sketch'],
  [nw('minimalistisk\\s+logo'), 'clean minimalist geometric brand emblem logo'],
  [nw('plakat'), 'editorial Swiss-grid graphic poster'],
  [nw('fotorealistisk'), 'ultra-photorealistic'],

  // Bindeord, Artikler & Preposisjoner
  [nw('med\\s+teksten'), 'featuring crisp typography reading'],
  [nw('i\\s+bakgrunnen'), 'in the background'],
  [nw('ved\\s+siden\\s+av'), 'beside'],
  [nw('på\\s+en'), 'on a'],
  [nw('på\\s+et'), 'on a'],
  [nw('på'), 'on'],
  [nw('i\\s+en'), 'in a'],
  [nw('i\\s+et'), 'in a'],
  [nw('i'), 'in'],
  [nw('ved\\s+en'), 'along a'],
  [nw('ved\\s+et'), 'by a'],
  [nw('ved'), 'at'],
  [nw('under'), 'beneath'],
  [nw('over'), 'above'],
  [nw('foran'), 'in front of'],
  [nw('og'), 'and'],
  [nw('med'), 'with'],
  [nw('som\\s+står'), 'standing'],
  [nw('som\\s+kjører'), 'driving'],
  [nw('en|ei|et'), 'a'],
];

const NORWEGIAN_INDICATOR_WORDS = nw(
  'en|ei|et|på|med|og|av|foran|under|over|solnedgang|regnvær|nordlys|kvinne|mann|portrett|nærbilde|fjell|fjord|hytte|bilde|farger|lys'
);

export function detectPromptLanguage(input: string): 'no' | 'en' | 'mixed' {
  const hasNoChars = /[æøåÆØÅ]/.test(input);
  const hasNoWords = NORWEGIAN_INDICATOR_WORDS.test(input);
  NORWEGIAN_INDICATOR_WORDS.lastIndex = 0;
  const hasEnWords = /\b(the|with|cinematic|portrait|lighting|mountain|sunset|standing|wearing)\b/i.test(
    input
  );

  if ((hasNoChars || hasNoWords) && hasEnWords) return 'mixed';
  if (hasNoChars || hasNoWords) return 'no';
  return 'en';
}

export function extractQuotedText(input: string): string | null {
  const match =
    input.match(/«([^»]+)»/) ||
    input.match(/"([^"]+)"/) ||
    input.match(/'([^']+)'/) ||
    input.match(/teksten\s+([A-ZÆØÅ0-9][A-ZÆØÅ0-9\s-]{1,28})/);
  return match ? match[1].trim() : null;
}

export function translateNorwegianConceptToStudioEnglish(rawPrompt: string): string {
  const placeholders: string[] = [];
  let working = rawPrompt.replace(/(«[^»]+»|"[^"]+"|'[^']+')/g, (match) => {
    placeholders.push(match);
    return `__QUOTE_${placeholders.length - 1}__`;
  });

  for (const [pattern, replacement] of NORWEGIAN_VISUAL_LEXICON) {
    pattern.lastIndex = 0;
    working = working.replace(pattern, replacement);
  }

  working = working.replace(/__QUOTE_(\d+)__/g, (_, idx) => placeholders[Number(idx)] ?? '');
  return working.replace(/\s+/g, ' ').trim();
}
