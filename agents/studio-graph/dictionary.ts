/**
 * Unicode-sikker ordgrense-bygger for norsk (håndterer æ, ø, å som ekte bokstaver,
 * i motsetning til ASCII \b i JavaScript).
 */
function nw(pattern: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`, 'giu');
}

export const NORWEGIAN_VISUAL_LEXICON: Array<[RegExp, string]> = [
  // Fjern kommando-prefikser ("lag et bilde av ...")
  [
    /^(kan\s+du\s+)?(lage?|generere?|tegne?|vise?|skape?)(\s+meg)?(\s+(et|en|ei))?(\s+(flott|fint|realistisk|fotorealistisk))?(\s+(bilde|foto|illustrasjon|maleri|portrett))?\s+(av|med|fra|over)\s+/iu,
    '',
  ],

  // Kjente norske landemerker (gir AI-en presis visuell arkitektur/geografi!)
  [
    nw('operaen\\s+i\\s+oslo|oslo\\s+opera(hus)?'),
    'the iconic Oslo Opera House in Bjørvika Oslo Norway, angular white Carrara marble and glass architectural landmark rising from the Oslo fjord waterfront',
  ],
  [nw('operaen'), 'the iconic white marble Oslo Opera House by the waterfront'],
  [nw('nidarosdomen'), 'Nidaros Cathedral gothic stone cathedral in Trondheim Norway'],
  [nw('bryggen\\s+i\\s+bergen'), 'historic colorful wooden Hanseatic wharf buildings of Bryggen in Bergen Norway'],
  [nw('preikestolen'), 'Pulpit Rock Preikestolen sheer granite cliff towering above Lysefjorden Norway'],
  [nw('trolltunga'), 'Trolltunga dramatic horizontal rock ledge jutting out high above Lake Ringedalsvatnet Norway'],
  [nw('holmenkollen'), 'Holmenkollen iconic ski jump tower overlooking Oslo Norway'],
  [nw('slottet\\s+i\\s+oslo|det\\s+kongelige\\s+slott'), 'The Royal Palace neoclassical yellow stucco landmark in Oslo Norway'],

  // Sammensatte uttrykk først
  [nw('(en|ei|et)\\s+ung\\s+kvinne'), 'a young Scandinavian woman'],
  [nw('(en|ei|et)\\s+ung\\s+mann'), 'a young man'],
  [nw('(en\\s+)?eldre\\s+fisker'), 'a weathered elderly fisherman'],
  [nw('portrett\\s+av'), 'intimate editorial portrait of'],
  [nw('nærbilde\\s+av'), 'detailed close-up shot of'],
  [nw('mørk\\s+ullgenser'), 'dark charcoal chunky Nordic wool sweater'],
  [nw('gul\\s+oljehyre'), 'heavy yellow maritime oilskin rain jacket'],
  [nw('skarpt\\s+blikk'), 'expressive sharp gaze'],
  [nw('regnvått\\s+vindu'), 'rain-speckled glass window'],
  [nw('norsk\\s+fjord'), 'dramatic Norwegian fjord surrounded by steep granite cliffs'],
  [nw('nordisk\\s+skog'), 'enchanted mossy Nordic pine forest'],
  [nw('røde\\s+rorbuer'), 'traditional red wooden fishermen cabins on stilts'],
  [nw('(en\\s+)?rød\\s+sportsbil'), 'a sleek crimson electric sports car'],
  [nw('svingete\\s+våt'), 'wet winding'],
  [nw('nybakt\\s+kanelbolle'), 'freshly baked artisanal Scandinavian cinnamon bun'],
  [nw('dampende\\s+kaffekopp'), 'steaming ceramic artisan coffee cup'],
  [nw('brent\\s+tre'), 'charred timber'],
  [nw('varm\\s+glød\\s+innenfra'), 'warm inviting interior tungsten glow'],
  [nw('minimalistisk\\s+logo'), 'clean minimalist geometric brand emblem logo'],
  [nw('med\\s+teksten'), 'featuring crisp typography reading'],
  [nw('i\\s+bakgrunnen'), 'in the background'],
  [nw('i\\s+forgrunnen'), 'in the foreground'],
  [nw('ved\\s+siden\\s+av'), 'beside'],
  [nw('midt\\s+i'), 'in the middle of'],
  [nw('på\\s+toppen\\s+av'), 'on top of'],

  // Mennesker & Roller
  [nw('kvinne(r)?'), 'woman'],
  [nw('mann|menn'), 'man'],
  [nw('jente(r)?'), 'girl'],
  [nw('gutt(er)?'), 'boy'],
  [nw('barn(a)?'), 'child'],
  [nw('baby'), 'baby'],
  [nw('familie'), 'family'],
  [nw('venner'), 'friends'],
  [nw('fisker'), 'fisherman'],
  [nw('astronaut'), 'astronaut'],
  [nw('viking(er)?'), 'Norse viking warrior'],
  [nw('kokk'), 'chef'],
  [nw('kunstner'), 'artist'],
  [nw('musiker'), 'musician'],
  [nw('ansikt(et)?'), 'face'],
  [nw('øyne(ne)?'), 'eyes'],
  [nw('smil(ende)?'), 'warm authentic smile'],
  [nw('fregner'), 'natural freckles'],
  [nw('skjegg'), 'textured beard'],
  [nw('hår(et)?'), 'hair'],

  // Dyr & Skapninger
  [nw('hund(en|er)?'), 'dog'],
  [nw('valp(en)?'), 'puppy'],
  [nw('katt(en|er)?'), 'cat'],
  [nw('kattunge'), 'kitten'],
  [nw('hest(en|er)?'), 'horse'],
  [nw('ulv(en|er)?'), 'wolf'],
  [nw('bjørn(en)?'), 'bear'],
  [nw('isbjørn'), 'polar bear'],
  [nw('elg(en)?'), 'majestic moose'],
  [nw('hjort(en)?'), 'stag deer'],
  [nw('reinsdyr'), 'Nordic reindeer'],
  [nw('fjellrev'), 'fluffy arctic fox'],
  [nw('rev(en)?'), 'red fox'],
  [nw('ørn(en)?'), 'golden eagle'],
  [nw('ugle(n)?'), 'owl'],
  [nw('fugl(en|er)?'), 'bird'],
  [nw('hval(en)?'), 'whale'],
  [nw('drage(n)?'), 'majestic dragon'],
  [nw('robot(en)?'), 'detailed robot'],

  // Natur, Vær & Steder
  [nw('nordlys(et)?'), 'luminous green and violet aurora borealis'],
  [nw('solnedgang(en)?'), 'dramatic golden sunset'],
  [nw('soloppgang(en)?'), 'crisp misty sunrise'],
  [nw('midnattssol'), 'golden arctic midnight sun'],
  [nw('blåtime(n)?'), 'arctic blue hour twilight'],
  [nw('skumring(en)?'), 'atmospheric dusk twilight'],
  [nw('kveldslys'), 'warm evening light'],
  [nw('morgenlys'), 'golden morning sunlight'],
  [nw('sollys'), 'natural sunlight'],
  [nw('måneskinn'), 'silver moonlight'],
  [nw('måne(n)?'), 'moon'],
  [nw('stjernehimmel'), 'starry night sky'],
  [nw('himmel(en)?'), 'sky'],
  [nw('sky(er|ene)?'), 'atmospheric clouds'],
  [nw('regnvær'), 'rainfall with wet reflections and raindrops'],
  [nw('regn(er)?'), 'rain'],
  [nw('lyn\\s+og\\s+torden|tordenvær'), 'dramatic thunderstorm with lightning'],
  [nw('snøstorm'), 'swirling blizzard snow'],
  [nw('snødekt(e)?'), 'snow-covered'],
  [nw('snø(en)?'), 'crisp snow'],
  [nw('is(en)?|isbre'), 'glacial ice'],
  [nw('tåke(te)?'), 'drifting atmospheric mist'],
  [nw('fjord(en|er)?'), 'deep dramatic Norwegian fjord'],
  [nw('fjellvei'), 'winding mountain road'],
  [nw('fjellkam'), 'rugged alpine ridge'],
  [nw('fjell(topper|topp|ene|et)?'), 'rugged mountains'],
  [nw('fossefall|foss(en)?'), 'cascading waterfall'],
  [nw('elv(en|a)?'), 'crystal clear river'],
  [nw('innsjø|vann(et)?'), 'calm reflective lake'],
  [nw('hav(et)?|sjø(en)?'), 'ocean waves'],
  [nw('strand(en|a)?'), 'sandy beach shoreline'],
  [nw('øy(a|er)?'), 'coastal island'],
  [nw('skog(en)?'), 'lush pine forest'],
  [nw('tre|trær(ne)?'), 'trees'],
  [nw('blomst(er|ene)?'), 'wildflowers'],
  [nw('eng(a|en)?'), ' sunlit meadow'],
  [nw('ørken'), 'sand dunes desert'],
  [nw('verdensrommet'), 'deep outer space nebula'],

  // By, Bygninger & Kjøretøy
  [nw('by(en)?|storby'), 'vibrant city'],
  [nw('gate(n|r)?'), 'cobblestone street'],
  [nw('havneby|havn(a|en)?'), 'harbor waterfront'],
  [nw('rorbu(er)?'), 'red wooden fishermen cabins on stilts'],
  [nw('hytte|tømmerhytte'), 'cozy Nordic timber cabin'],
  [nw('hus(et)?'), 'house'],
  [nw('slott(et)?'), 'castle'],
  [nw('kirke|stavkirke'), 'wooden stave church'],
  [nw('fyrtårn'), 'coastal lighthouse on rocky cliffs'],
  [nw('bro(en)?'), 'bridge'],
  [nw('romskip'), 'futuristic spacecraft'],
  [nw('sportsbil'), 'sleek sports car'],
  [nw('bil(en)?'), 'car'],
  [nw('motorsykkel'), 'motorcycle'],
  [nw('sykkel'), 'bicycle'],
  [nw('tog(et)?'), 'train'],
  [nw('fly(et)?'), 'aircraft'],
  [nw('trebåt'), 'handcrafted wooden boat'],
  [nw('seilbåt'), 'sailboat'],
  [nw('båt(en)?|skip(et)?'), 'boat'],

  // Mat, Drikke, Klær & Interiør
  [nw('kanelbolle(r)?'), 'artisanal cinnamon bun'],
  [nw('perlesukker'), 'pearl sugar'],
  [nw('brunost'), 'Norwegian caramel whey cheese'],
  [nw('brød'), 'crusty artisan bread'],
  [nw('kake'), 'pastry cake'],
  [nw('mat'), 'gourmet food'],
  [nw('kaffekopp'), 'ceramic coffee cup'],
  [nw('kaffe'), 'coffee'],
  [nw('kaffebrenneri'), 'specialty coffee roastery'],
  [nw('parfymeflaske'), 'luxury glass perfume bottle'],
  [nw('klokke|armbåndsur'), 'luxury mechanical wristwatch'],
  [nw('messingkork'), 'brushed brass cap'],
  [nw('skiferstein'), 'wet dark slate stone'],
  [nw('vanndråper'), 'water droplets'],
  [nw('trebord'), 'rustic oak table'],
  [nw('bord(et)?'), 'table'],
  [nw('stol(en)?'), 'chair'],
  [nw('stue(n)?'), 'Scandinavian living room interior'],
  [nw('kjøkken(et)?'), 'modern kitchen interior'],
  [nw('soverom'), 'serene bedroom interior'],
  [nw('peis(en|ild)?'), 'glowing fireplace'],
  [nw('stearinlys'), 'warm candlelight'],
  [nw('vindu(et)?'), 'window'],
  [nw('glassflater'), 'floor-to-ceiling glass'],
  [nw('ullgenser|genser'), 'knitted wool sweater'],
  [nw('jakke'), 'jacket'],
  [nw('kjole'), 'flowing dress'],
  [nw('skjerf'), 'woven scarf'],

  // Farger, Adjektiver & Kunstuttrykk
  [nw('rød(t|e)?'), 'crimson red'],
  [nw('blå(tt|e)?'), 'deep blue'],
  [nw('grønn(t|e)?'), 'emerald green'],
  [nw('gul(t|e)?'), 'golden yellow'],
  [nw('hvit(t|e)?'), 'crisp white'],
  [nw('svart(e)?|sort(e)?'), 'matte black'],
  [nw('mørk(t|e)?'), 'dark moody'],
  [nw('lys(t|e|ende)?'), 'glowing luminous'],
  [nw('gyllen(t|e)?|gull'), 'warm golden'],
  [nw('sølv'), 'brushed silver'],
  [nw('vakker(t|re)?|nydelig'), 'breathtaking'],
  [nw('dramatisk(e)?'), 'dramatic'],
  [nw('koselig(e)?'), 'cozy warm'],
  [nw('moderne'), 'contemporary minimalist'],
  [nw('gammel(t|le)?|antikk'), 'weathered vintage'],
  [nw('stor(t|e)?|mektig'), 'grand'],
  [nw('liten|lite|små'), 'small delicate'],
  [nw('magisk(e)?|eventyrlig(e)?'), 'enchanted magical'],
  [nw('futuristisk(e)?'), 'futuristic sci-fi'],
  [nw('fotorealistisk(e)?'), 'ultra-photorealistic'],
  [nw('nærbilde'), 'detailed close-up'],
  [nw('akvarell'), 'fine-art watercolor'],
  [nw('oljemaleri'), 'impasto oil painting'],
  [nw('blyantskisse'), 'graphite pencil sketch'],
  [nw('plakat'), 'editorial graphic poster'],

  // Verb & Preposisjoner
  [nw('løper|løpende'), 'running'],
  [nw('går|gående'), 'walking'],
  [nw('står|stående'), 'standing'],
  [nw('sitter|sittende'), 'sitting'],
  [nw('kjører|kjørende'), 'driving'],
  [nw('flyr|flyvende'), 'flying'],
  [nw('leser'), 'reading'],
  [nw('spiser'), 'eating'],
  [nw('drikker'), 'drinking'],
  [nw('ser\\s+utover'), 'looking out over'],
  [nw('som\\s+er'), 'that is'],
  [nw('som'), 'that'],
  [nw('på\\s+en|på\\s+ei|på\\s+et'), 'on a'],
  [nw('på'), 'on'],
  [nw('i\\s+en|i\\s+ei|i\\s+et'), 'in a'],
  [nw('i'), 'in'],
  [nw('ved\\s+en|ved\\s+et'), 'by a'],
  [nw('ved'), 'by'],
  [nw('langs'), 'along'],
  [nw('under'), 'beneath'],
  [nw('over'), 'above'],
  [nw('foran'), 'in front of'],
  [nw('bak'), 'behind'],
  [nw('mellom'), 'between'],
  [nw('gjennom'), 'through'],
  [nw('rundt'), 'around'],
  [nw('fra'), 'from'],
  [nw('til'), 'to'],
  [nw('og'), 'and'],
  [nw('med'), 'with'],
  [nw('uten'), 'without'],
  [nw('en|ei|et'), 'a'],
];

const NORWEGIAN_INDICATOR_WORDS = nw(
  'en|ei|et|på|med|og|av|foran|under|over|solnedgang|regnvær|nordlys|kvinne|mann|hund|katt|portrett|nærbilde|fjell|fjord|hytte|bilde|farger|lys|skog|strand'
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
