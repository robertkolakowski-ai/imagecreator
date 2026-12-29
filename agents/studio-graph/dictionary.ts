/**
 * Unicode-sikker ordgrense-bygger for norsk (håndterer æ, ø, å som ekte bokstaver,
 * i motsetning til ASCII \b i JavaScript).
 */
function nw(pattern: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`, 'giu');
}

interface LandmarkRule {
  triggerNo: RegExp;
  replaceEn: RegExp;
  visualDescription: string;
}

const NORWEGIAN_LANDMARK_RULES: LandmarkRule[] = [
  {
    triggerNo: nw('operaen(\\s+i\\s+oslo)?|oslo\\s+opera(hus)?'),
    replaceEn:
      /\b(the\s+)?(oslo\s+opera\s+house|opera\s+house(\s+in\s+oslo)?|opera\s+in\s+oslo|operaen(\s+(i|in)\s+oslo)?|the\s+opera)(\s+(i|in)\s+oslo)?\b/i,
    visualDescription:
      'the iconic Oslo Opera House in Bjørvika Oslo Norway, sleek angular white Carrara marble and glass modern architecture rising from the Oslo fjord waterfront',
  },
  {
    triggerNo: nw('nidarosdomen'),
    replaceEn: /\b(the\s+)?(nidaros\s+cathedral|nidarosdomen)(\s+in\s+trondheim)?\b/i,
    visualDescription:
      'Nidaros Cathedral gothic stone cathedral with ornate west front facade in Trondheim Norway',
  },
  {
    triggerNo: nw('bryggen(\\s+i\\s+bergen)?'),
    replaceEn: /\b(the\s+)?(bryggen(\s+wharf)?(\s+in\s+bergen)?)\b/i,
    visualDescription:
      'historic colorful wooden Hanseatic wharf buildings of Bryggen along the harbor in Bergen Norway',
  },
  {
    triggerNo: nw('preikestolen'),
    replaceEn: /\b(the\s+)?(pulpit\s+rock|preikestolen)\b/i,
    visualDescription:
      'Pulpit Rock Preikestolen sheer flat-topped granite cliff towering 604 meters above Lysefjorden Norway',
  },
  {
    triggerNo: nw('trolltunga'),
    replaceEn: /\b(the\s+)?trolltunga\b/i,
    visualDescription:
      'Trolltunga dramatic horizontal rock ledge jutting out high above glacial Lake Ringedalsvatnet Norway',
  },
  {
    triggerNo: nw('holmenkollen'),
    replaceEn: /\b(the\s+)?holmenkollen(\s+ski\s+jump)?\b/i,
    visualDescription:
      'Holmenkollen iconic modern steel and concrete ski jump tower overlooking Oslo Norway',
  },
  {
    triggerNo: nw('slottet\\s+i\\s+oslo|det\\s+kongelige\\s+slott'),
    replaceEn: /\b(the\s+)?(royal\s+palace(\s+in\s+oslo)?|slottet\s+i\s+oslo)\b/i,
    visualDescription:
      'The Royal Palace neoclassical yellow stucco landmark at the top of Karl Johans gate in Oslo Norway',
  },
];

/**
 * Beriker engelske oversettelser med arkitektoniske/geografiske detaljer når brukeren
 * nevner kjente norske landemerker (f.eks. "ung dame foran operaen i oslo").
 */
/** «Elg» blir ofte oversatt til «elk», og da tegner bildemodellene en hjort. */
export function fixNorwegianAnimals(english: string, norwegian: string): string {
  if (!/(?<!\p{L})elg(?!\p{L}*(?:hund|ant))/iu.test(norwegian)) return english;
  return english
    .replace(/\b(a)n(\s+)elk\b/gi, '$1$2moose')
    .replace(/\belks?\b/gi, (word) => (word[0] === 'E' ? 'Moose' : 'moose'));
}

export function enrichNorwegianLandmarks(
  translatedEnglish: string,
  originalPrompt: string
): string {
  let result = translatedEnglish;
  for (const rule of NORWEGIAN_LANDMARK_RULES) {
    if (result.includes(rule.visualDescription)) {
      continue;
    }
    rule.triggerNo.lastIndex = 0;
    if (rule.triggerNo.test(originalPrompt)) {
      if (rule.replaceEn.test(result)) {
        result = result.replace(rule.replaceEn, rule.visualDescription);
      } else {
        result = `${result}, ${rule.visualDescription}`;
      }
    }
  }
  return result.replace(/\s+/g, ' ').trim();
}

export const NORWEGIAN_VISUAL_LEXICON: Array<[RegExp, string]> = [
  // Fjern kommando-prefikser ("lag et bilde av ...")
  [
    /^(kan\s+du\s+)?(vær\s+så\s+snill\s+og\s+)?(lage?|generere?|tegne?|vise?|skape?|male?|ta)(\s+meg)?(\s+(et|en|ei))?(\s+(flott|fint|kult|nydelig|realistisk|fotorealistisk|skarpt))?(\s+(bilde|foto|fotografi|illustrasjon|maleri|portrett|design))?\s+(av|med|fra|over)\s+/iu,
    '',
  ],
  [/^(et|en|ei)\s+(bilde|foto|fotografi)\s+(av|fra|med)\s+/iu, ''],

  // Sammensatte uttrykk først
  [nw('(en|ei|et)?\\s*ung\\s+(kvinne|dame)'), 'a young Scandinavian woman'],
  [nw('(en|ei|et)?\\s*ung\\s+mann'), 'a young man'],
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
  [nw('på\\s+taket\\s+av'), 'on the roof of'],

  // Bilderedigering & LinkedIn-uttrykk
  [nw('bytt(\\s+ut)?|endre'), 'change'],
  [nw('klær(ne)?|antrekk(et)?'), 'outfit'],
  [nw('marineblå'), 'tailored navy blue'],
  [nw('mørkeblå'), 'dark navy'],
  [nw('blazer'), 'blazer'],
  [nw('dressjakke|dress'), 'suit jacket'],
  [nw('hvit\\s+skjorte'), 'crisp white dress shirt'],
  [nw('skjorte'), 'shirt'],
  [nw('skandinavisk\\s+kontor(miljø)?|nordisk\\s+kontor(miljø)?'), 'bright modern Scandinavian office'],
  [nw('lyst\\s+moderne'), 'bright modern'],
  [nw('kontor(et|miljø)?'), 'modern office'],
  [nw('studiobakgrunn'), 'clean studio backdrop'],
  [nw('bakgrunn(en)?'), 'background'],
  [nw('behold'), 'keep'],
  [nw('personens'), "the person's"],
  [nw('ansiktstrekk'), 'facial features'],
  [nw('helt\\s+uendret|uendret|identisk'), 'completely unchanged'],

  // Mennesker & Roller
  [nw('kvinne(r|n)?|dame(r|n)?'), 'woman'],
  [nw('mann(en)?|menn'), 'man'],
  [nw('jente(r|n)?'), 'girl'],
  [nw('gutt(er|en)?'), 'boy'],
  [nw('et\\s+barn'), 'a child'],
  [nw('barnet'), 'the child'],
  [nw('barn(a)?'), 'children'],
  [nw('ung(t|e)?'), 'young'],
  [nw('baby'), 'baby'],
  [nw('familie(n)?'), 'family'],
  [nw('venner|venn(en)?'), 'friends'],
  [nw('fisker'), 'fisherman'],
  [nw('astronaut'), 'astronaut'],
  [nw('viking(er)?'), 'Norse viking warrior'],
  [nw('kokk'), 'chef'],
  [nw('kunstner'), 'artist'],
  [nw('musiker'), 'musician'],
  [nw('ansikt(et)?'), 'face'],
  [nw('øyne(ne)?'), 'eyes'],
  [nw('smil(er|ende)?'), 'smiling warmly'],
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

  // Kamerabevegelse, Video & Redigering
  [nw('kamerapanorering|panorering'), 'smooth cinematic camera pan'],
  [nw('kamerabevegelse'), 'smooth cinematic camera movement'],
  [nw('kranbevegelse'), 'majestic crane shot rising upward'],
  [nw('blunker'), 'blinks naturally'],
  [nw('bris'), 'gentle breeze'],
  [nw('rolig'), 'calm smooth'],
  [nw('jevn'), 'steady'],
  [nw('fremover'), 'forward'],
  [nw('bakover'), 'backward'],
  [nw('oppover'), 'upward'],
  [nw('horisontal'), 'horizontal'],
  [nw('vannspeiling(er)?'), 'water reflections'],
  [nw('behold(e)?'), 'keep'],
  [nw('uendret'), 'completely unchanged'],
  [nw('ullkåpe|kåpe'), 'tailored wool coat'],
  [nw('åpen\\s+skjortekrage'), 'open shirt collar'],
  [nw('ren\\s+flate'), 'clean unbranded surface'],
  [nw('lysne\\s+poser'), 'brighten bags'],
  [
    nw('profesjonelt\\s+skandinavisk\\s+linkedin-portrett\\s+av\\s+denne\\s+personen'),
    'professional Scandinavian executive LinkedIn headshot of this person',
  ],
  [nw('denne\\s+personen'), 'this person'],
  [nw('vennlig(,\\s*imøtekommende)?'), 'warm and approachable'],
  [
    nw('betydelig\\s+dempede\\s+rynker,\\s*jevnere\\s+panne\\s+og\\s+uthvilt\\s+naturlig\\s+hudtekstur'),
    'significantly softened facial wrinkles, smoother forehead, and refreshed natural skin',
  ],
  [
    nw('krystallklar\\s+fokus\\s+på\\s+øynene\\s+og\\s+naturlig\\s+lysglimt\\s+i\\s+blikket'),
    'tack-sharp focus on the eyes with natural studio catchlights',
  ],
  [
    nw('velstelt\\s+og\\s+naturlig\\s+hår\\s+uten\\s+løse\\s+flisete\\s+hårstrå'),
    'neatly groomed natural hair without stray flyaway hairs',
  ],
  [
    nw('uten\\s+forstyrrende\\s+lysreflekser\\s+i\\s+eventuelle\\s+brilleglass'),
    'with clean eyeglass lenses free of distracting glare',
  ],
  [
    nw('kan\\s+du\\s+fjerne\\s+(en\\s+)?(større\\s+del\\s+av\\s+|mange\\s+av\\s+|alle\\s+)?rynke(r|ne)?'),
    'significantly smooth and reduce facial wrinkles, forehead lines, crow’s feet, and under-eye creases for a refreshed natural look',
  ],
  [
    nw('(fjern(e)?|demp(e)?|reduser(e)?|glatt(e)?\\s+ut)\\s+(en\\s+)?(større\\s+del\\s+av\\s+|mange\\s+av\\s+|alle\\s+)?rynke(r|ne)?'),
    'significantly smooth and reduce facial wrinkles, forehead lines, crow’s feet, and under-eye creases for a refreshed natural look',
  ],
  [nw('rynke(r|ne)?'), 'facial wrinkles, forehead lines, and crow’s feet'],
  [nw('glatt(ere)?\\s+hud|jevn(ere)?\\s+hud'), 'smooth even rejuvenated skin'],
  [nw('poser\\s+under\\s+øynene|mørke\\s+ringer'), 'under-eye bags and dark circles'],
  [nw('dobbelthake(n)?'), 'defined clean jawline'],
  [nw('varmere\\s+smil'), 'warmer approachable natural smile'],
  [nw('uten\\s+slips'), 'open collar without necktie'],
  [nw('slips(et)?'), 'necktie'],
  [nw('dressjakke(n)?|blazer'), 'tailored blazer suit jacket'],
  [nw('skjorte(n)?'), 'crisp dress shirt'],
  [nw('brilleglass(ene)?|briller'), 'eyeglasses'],
  [nw('fjern(e)?'), 'remove'],
  [nw('bytt\\s+antrekk|bytt\\s+klær'), 'change outfit'],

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
  [nw('(et|hvert)\\s+tre'), 'a tree'],
  [nw('(av|i)\\s+tre'), 'made of wood'],
  [nw('trær(ne)?'), 'trees'],
  [nw('tre'), 'three'],
  [nw('blomst(er|ene)?'), 'wildflowers'],
  [nw('eng(a|en)?'), 'sunlit meadow'],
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
  [nw('stue(n)?'), 'living room interior'],
  [nw('kjøkken(et)?'), 'kitchen interior'],
  [nw('soverom'), 'bedroom interior'],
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
  [nw('år\\s+gam(mel|melt|le)'), 'year old'],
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
  [nw('utenfor'), 'outside'],
  [nw('inne\\s+i'), 'inside'],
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
  'en|ei|et|på|med|og|av|foran|bak|utenfor|ung|dame|kvinne|mann|jente|gutt|hund|katt|operaen|oslo|solnedgang|regnvær|nordlys|portrett|nærbilde|fjell|fjord|hytte|bilde|farger|lys|skog|strand|' +
    'til|fra|uten|ikke|som|jeg|meg|skal|fjern|fjerne|bytt|endre|legg|sett|behold|hvit|hvitt|svart|gul|gult|brun|bil|bilen'
);

export function detectPromptLanguage(input: string): 'no' | 'en' | 'mixed' {
  const hasNoChars = /[æøåÆØÅ]/.test(input);
  const hasNoWords = NORWEGIAN_INDICATOR_WORDS.test(input);
  NORWEGIAN_INDICATOR_WORDS.lastIndex = 0;
  const hasEnWords =
    /\b(the|a|an|of|and|in|on|with|cinematic|portrait|lighting|mountain|sunset|standing|wearing)\b/i.test(input);

  if ((hasNoChars || hasNoWords) && hasEnWords) return 'mixed';
  // Appen er norsk. Uten tydelig engelsk går teksten til oversetting, for engelsk tåler det, mens norsk ikke tåler å stå.
  return hasEnWords ? 'en' : 'no';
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

  working = enrichNorwegianLandmarks(working, rawPrompt);
  working = working.replace(/__QUOTE_(\d+)__/g, (_, idx) => placeholders[Number(idx)] ?? '');
  return working.replace(/\s+/g, ' ').trim();
}
