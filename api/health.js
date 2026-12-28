// Auto-bundled ESM Serverless Function for Vercel (zero relative .ts imports)

// agents/builder-graph/blueprint.ts
var APP_BUILDER_BLUEPRINT = {
  id: "app-builder-graph",
  title: "App-Bygger Agentgraf (Multi-Agent Engineering DAG)",
  subtitle: "Orkestrering av 6 spesialiserte produkt-, design-, AI- og kritiker-agenter med kvalitets-loop (\u2265 9.4/10) for \xE5 bygge en best-i-klassen bilde-app",
  version: "1.0.0",
  nodes: [
    {
      id: "product_strategist",
      order: 1,
      name: "Produkt- & \xD8konomi-arkitekt",
      role: "Benchmark mot Krea, Leonardo & Midjourney + NOK-prismodell",
      category: "architecture",
      description: "Definerer kravspek for fotorealisme + alle bildesjangre til lavest mulig pris (Gratis \u2192 4 \xF8re hurtigutkast \u2192 38 \xF8re Studio HD \u2192 4K oppskalering uten m\xE5nedsabonnement).",
      systemDirective: "Establish best-in-class product scope, user journeys, and transparent NOK/\xF8re pay-as-you-go unit economics.",
      inputs: ["Brukerbehov (Norsk)", "Bransjereferanser (Krea/Runway/Linear)"],
      outputs: ["Produkt-PRD", "Pris- & Modellmatrise", "Kjerne-brukerreiser"],
      position: { x: 60, y: 155 }
    },
    {
      id: "design_system_director",
      order: 2,
      name: "Visuell Design-regiss\xF8r",
      role: "Dark Pro-Studio tokens, typografi & fargehierarki",
      category: "ui",
      description: "Etablerer karbon/obsidian overflatehierarki (#07080C \u2192 #141824), 1px presisjonsrammer, Inter + JetBrains Mono telemetri og disiplinert kontrast slik at selve bildet alltid har hovedrollen.",
      systemDirective: "Enforce Dark Pro-Studio visual system: obsidian layering, hairline borders, tabular monospace metrics, zero decorative clutter.",
      inputs: ["Produkt-PRD", "Referansestil: Dark Pro-Studio"],
      outputs: ["Design Tokens (Tailwind/CSS)", "Komponent-kontrakter", "Kontrast-regler"],
      position: { x: 330, y: 65 }
    },
    {
      id: "ux_interaction_architect",
      order: 3,
      name: "UI- & Interaksjons-arkitekt",
      role: "Arbeidsflate, hurtigtaster, F\xF8r/Etter & M\xF8rkerom-flyt",
      category: "ui",
      description: "Designer 3-soners studio-oppsett: Venstre fotokontroll-dokk, Senter-scene med flytende kommandolinje (\u2318+Enter) og sanntids agent-indikator, samt dedikert M\xF8rkerom og Galleri.",
      systemDirective: "Architect zero-friction creative workflows: progressive disclosure, instant seed-locked HD upgrades, split-view comparison, and responsive studio ergonomics.",
      inputs: ["Kjerne-brukerreiser", "Design Tokens"],
      outputs: ["Skjermarkitektur (5 visninger)", "Tilstandsflyt", "Interaksjonsm\xF8nstre"],
      position: { x: 330, y: 250 }
    },
    {
      id: "ai_pipeline_engineer",
      order: 4,
      name: "AI- & Agent-Pipeline-ingeni\xF8r",
      role: "Runtime 6-noders bilde-agentgraf, norsk leksikon & adaptere",
      category: "synthesis",
      description: "Bygger selve bildegenererings-grafen (Intensjon \u2192 Norsk Magisk Prompt \u2192 Kameraoptikk \u2192 Prisruter \u2192 Syntese \u2192 Kritiker) med st\xF8tte for fal.ai, Together og Gratis-motor.",
      systemDirective: "Implement deterministic + multi-provider synthesis graph with Norwegian visual translation, camera physics tokens, and resilient fallback.",
      inputs: ["Pris- & Modellmatrise", "9 Bildesjangre"],
      outputs: ["agents/studio-graph/*", "Multi-provider Bilde-motor", "4K Canvas Oppskalerer"],
      position: { x: 610, y: 65 }
    },
    {
      id: "fullstack_builder",
      order: 5,
      name: "Fullstack Studio-utvikler",
      role: "React 18 + TypeScript + Tailwind + Express/Vite integrasjon",
      category: "architecture",
      description: "Implementerer alle visninger (Studio, Interaktiv Agent Graph, M\xF8rkerom med LUT-er, Utforsk-galleri, \xD8konomi & API-hvelv) og samlet Express/Vite-server.",
      systemDirective: "Compile clean, strictly-typed TypeScript frontend and backend with sub-50ms UI transitions and persistent local studio state.",
      inputs: ["Design Tokens", "Skjermarkitektur", "agents/studio-graph/*"],
      outputs: ["Kj\xF8rende Web-App (src/* + server/*)", "8 Studio Showcase-oppskrifter"],
      position: { x: 610, y: 250 }
    },
    {
      id: "design_qa_critic",
      order: 6,
      name: "Design- & Kvalitetskritiker (Gate)",
      role: "Automatisk revisjon av UI, funksjon, TypeScript & prismodell",
      category: "critic",
      description: "Evaluerer den ferdige appen mot 10 kvalitetskriterier (visuell presisjon, bildekvalitet p\xE5 tvers av sjangre, norsk spr\xE5k, F\xF8r/Etter-verkt\xF8y, m\xF8rkerom og \xF8re-\xF8konomi). Sender tilbake ved score < 9.4.",
      systemDirective: "Audit visual hierarchy, functional completeness, TypeScript safety, and cost transparency; loop back to Design/Builder if score < 9.4/10.",
      inputs: ["Kj\xF8rende Web-App", "Design Tokens", "Produkt-PRD"],
      outputs: ["Verifisert Leveranserapport (\u2265 9.4/10)", "Produksjonsklar App"],
      position: { x: 890, y: 155 }
    }
  ],
  edges: [
    { id: "b1", from: "product_strategist", to: "design_system_director", label: "Krav & posisjonering" },
    { id: "b2", from: "product_strategist", to: "ai_pipeline_engineer", label: "NOK/\xF8re modellstrategi" },
    { id: "b3", from: "design_system_director", to: "ux_interaction_architect", label: "Obsidian tokens & typografi" },
    { id: "b4", from: "ux_interaction_architect", to: "fullstack_builder", label: "5-visnings UX-spek" },
    { id: "b5", from: "ai_pipeline_engineer", to: "fullstack_builder", label: "Studio Agent-motor" },
    { id: "b6", from: "fullstack_builder", to: "design_qa_critic", label: "Kandidat-bygg" },
    {
      id: "b7",
      from: "design_qa_critic",
      to: "design_system_director",
      label: "UI-revisjon hvis < 9.4",
      conditional: true
    },
    {
      id: "b8",
      from: "design_qa_critic",
      to: "fullstack_builder",
      label: "Kode-revisjon hvis < 9.4",
      conditional: true
    }
  ]
};

// agents/studio-graph/dictionary.ts
function nw(pattern) {
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`, "giu");
}
var NORWEGIAN_LANDMARK_RULES = [
  {
    triggerNo: nw("operaen(\\s+i\\s+oslo)?|oslo\\s+opera(hus)?"),
    replaceEn: /\b(the\s+)?(oslo\s+opera\s+house|opera\s+house(\s+in\s+oslo)?|opera\s+in\s+oslo|operaen(\s+(i|in)\s+oslo)?|the\s+opera)(\s+(i|in)\s+oslo)?\b/i,
    visualDescription: "the iconic Oslo Opera House in Bj\xF8rvika Oslo Norway, sleek angular white Carrara marble and glass modern architecture rising from the Oslo fjord waterfront"
  },
  {
    triggerNo: nw("nidarosdomen"),
    replaceEn: /\b(the\s+)?(nidaros\s+cathedral|nidarosdomen)(\s+in\s+trondheim)?\b/i,
    visualDescription: "Nidaros Cathedral gothic stone cathedral with ornate west front facade in Trondheim Norway"
  },
  {
    triggerNo: nw("bryggen(\\s+i\\s+bergen)?"),
    replaceEn: /\b(the\s+)?(bryggen(\s+wharf)?(\s+in\s+bergen)?)\b/i,
    visualDescription: "historic colorful wooden Hanseatic wharf buildings of Bryggen along the harbor in Bergen Norway"
  },
  {
    triggerNo: nw("preikestolen"),
    replaceEn: /\b(the\s+)?(pulpit\s+rock|preikestolen)\b/i,
    visualDescription: "Pulpit Rock Preikestolen sheer flat-topped granite cliff towering 604 meters above Lysefjorden Norway"
  },
  {
    triggerNo: nw("trolltunga"),
    replaceEn: /\b(the\s+)?trolltunga\b/i,
    visualDescription: "Trolltunga dramatic horizontal rock ledge jutting out high above glacial Lake Ringedalsvatnet Norway"
  },
  {
    triggerNo: nw("holmenkollen"),
    replaceEn: /\b(the\s+)?holmenkollen(\s+ski\s+jump)?\b/i,
    visualDescription: "Holmenkollen iconic modern steel and concrete ski jump tower overlooking Oslo Norway"
  },
  {
    triggerNo: nw("slottet\\s+i\\s+oslo|det\\s+kongelige\\s+slott"),
    replaceEn: /\b(the\s+)?(royal\s+palace(\s+in\s+oslo)?|slottet\s+i\s+oslo)\b/i,
    visualDescription: "The Royal Palace neoclassical yellow stucco landmark at the top of Karl Johans gate in Oslo Norway"
  }
];
var NORWEGIAN_VISUAL_LEXICON = [
  // Fjern kommando-prefikser ("lag et bilde av ...")
  [
    /^(kan\s+du\s+)?(vær\s+så\s+snill\s+og\s+)?(lage?|generere?|tegne?|vise?|skape?|male?|ta)(\s+meg)?(\s+(et|en|ei))?(\s+(flott|fint|kult|nydelig|realistisk|fotorealistisk|skarpt))?(\s+(bilde|foto|fotografi|illustrasjon|maleri|portrett|design))?\s+(av|med|fra|over)\s+/iu,
    ""
  ],
  [/^(et|en|ei)\s+(bilde|foto|fotografi)\s+(av|fra|med)\s+/iu, ""],
  // Sammensatte uttrykk først
  [nw("(en|ei|et)?\\s*ung\\s+(kvinne|dame)"), "a young Scandinavian woman"],
  [nw("(en|ei|et)?\\s*ung\\s+mann"), "a young man"],
  [nw("(en\\s+)?eldre\\s+fisker"), "a weathered elderly fisherman"],
  [nw("portrett\\s+av"), "intimate editorial portrait of"],
  [nw("n\xE6rbilde\\s+av"), "detailed close-up shot of"],
  [nw("m\xF8rk\\s+ullgenser"), "dark charcoal chunky Nordic wool sweater"],
  [nw("gul\\s+oljehyre"), "heavy yellow maritime oilskin rain jacket"],
  [nw("skarpt\\s+blikk"), "expressive sharp gaze"],
  [nw("regnv\xE5tt\\s+vindu"), "rain-speckled glass window"],
  [nw("norsk\\s+fjord"), "dramatic Norwegian fjord surrounded by steep granite cliffs"],
  [nw("nordisk\\s+skog"), "enchanted mossy Nordic pine forest"],
  [nw("r\xF8de\\s+rorbuer"), "traditional red wooden fishermen cabins on stilts"],
  [nw("(en\\s+)?r\xF8d\\s+sportsbil"), "a sleek crimson electric sports car"],
  [nw("svingete\\s+v\xE5t"), "wet winding"],
  [nw("nybakt\\s+kanelbolle"), "freshly baked artisanal Scandinavian cinnamon bun"],
  [nw("dampende\\s+kaffekopp"), "steaming ceramic artisan coffee cup"],
  [nw("brent\\s+tre"), "charred timber"],
  [nw("varm\\s+gl\xF8d\\s+innenfra"), "warm inviting interior tungsten glow"],
  [nw("minimalistisk\\s+logo"), "clean minimalist geometric brand emblem logo"],
  [nw("med\\s+teksten"), "featuring crisp typography reading"],
  [nw("i\\s+bakgrunnen"), "in the background"],
  [nw("i\\s+forgrunnen"), "in the foreground"],
  [nw("ved\\s+siden\\s+av"), "beside"],
  [nw("midt\\s+i"), "in the middle of"],
  [nw("p\xE5\\s+toppen\\s+av"), "on top of"],
  [nw("p\xE5\\s+taket\\s+av"), "on the roof of"],
  // Bilderedigering & LinkedIn-uttrykk
  [nw("bytt(\\s+ut)?|endre"), "change"],
  [nw("kl\xE6r(ne)?|antrekk(et)?"), "outfit"],
  [nw("marinebl\xE5"), "tailored navy blue"],
  [nw("m\xF8rkebl\xE5"), "dark navy"],
  [nw("blazer"), "blazer"],
  [nw("dressjakke|dress"), "suit jacket"],
  [nw("hvit\\s+skjorte"), "crisp white dress shirt"],
  [nw("skjorte"), "shirt"],
  [nw("skandinavisk\\s+kontor(milj\xF8)?|nordisk\\s+kontor(milj\xF8)?"), "bright modern Scandinavian office"],
  [nw("lyst\\s+moderne"), "bright modern"],
  [nw("kontor(et|milj\xF8)?"), "modern office"],
  [nw("studiobakgrunn"), "clean studio backdrop"],
  [nw("bakgrunn(en)?"), "background"],
  [nw("behold"), "keep"],
  [nw("personens"), "the person's"],
  [nw("ansiktstrekk"), "facial features"],
  [nw("helt\\s+uendret|uendret|identisk"), "completely unchanged"],
  // Mennesker & Roller
  [nw("kvinne(r|n)?|dame(r|n)?"), "woman"],
  [nw("mann(en)?|menn"), "man"],
  [nw("jente(r|n)?"), "girl"],
  [nw("gutt(er|en)?"), "boy"],
  [nw("et\\s+barn"), "a child"],
  [nw("barnet"), "the child"],
  [nw("barn(a)?"), "children"],
  [nw("ung(t|e)?"), "young"],
  [nw("baby"), "baby"],
  [nw("familie(n)?"), "family"],
  [nw("venner|venn(en)?"), "friends"],
  [nw("fisker"), "fisherman"],
  [nw("astronaut"), "astronaut"],
  [nw("viking(er)?"), "Norse viking warrior"],
  [nw("kokk"), "chef"],
  [nw("kunstner"), "artist"],
  [nw("musiker"), "musician"],
  [nw("ansikt(et)?"), "face"],
  [nw("\xF8yne(ne)?"), "eyes"],
  [nw("smil(er|ende)?"), "smiling warmly"],
  [nw("fregner"), "natural freckles"],
  [nw("skjegg"), "textured beard"],
  [nw("h\xE5r(et)?"), "hair"],
  // Dyr & Skapninger
  [nw("hund(en|er)?"), "dog"],
  [nw("valp(en)?"), "puppy"],
  [nw("katt(en|er)?"), "cat"],
  [nw("kattunge"), "kitten"],
  [nw("hest(en|er)?"), "horse"],
  [nw("ulv(en|er)?"), "wolf"],
  [nw("bj\xF8rn(en)?"), "bear"],
  [nw("isbj\xF8rn"), "polar bear"],
  [nw("elg(en)?"), "majestic moose"],
  [nw("hjort(en)?"), "stag deer"],
  [nw("reinsdyr"), "Nordic reindeer"],
  [nw("fjellrev"), "fluffy arctic fox"],
  [nw("rev(en)?"), "red fox"],
  [nw("\xF8rn(en)?"), "golden eagle"],
  [nw("ugle(n)?"), "owl"],
  [nw("fugl(en|er)?"), "bird"],
  [nw("hval(en)?"), "whale"],
  [nw("drage(n)?"), "majestic dragon"],
  [nw("robot(en)?"), "detailed robot"],
  // Kamerabevegelse, Video & Redigering
  [nw("kamerapanorering|panorering"), "smooth cinematic camera pan"],
  [nw("kamerabevegelse"), "smooth cinematic camera movement"],
  [nw("kranbevegelse"), "majestic crane shot rising upward"],
  [nw("blunker"), "blinks naturally"],
  [nw("bris"), "gentle breeze"],
  [nw("rolig"), "calm smooth"],
  [nw("jevn"), "steady"],
  [nw("fremover"), "forward"],
  [nw("bakover"), "backward"],
  [nw("oppover"), "upward"],
  [nw("horisontal"), "horizontal"],
  [nw("vannspeiling(er)?"), "water reflections"],
  [nw("behold(e)?"), "keep"],
  [nw("uendret"), "completely unchanged"],
  [nw("ullk\xE5pe|k\xE5pe"), "tailored wool coat"],
  [nw("\xE5pen\\s+skjortekrage"), "open shirt collar"],
  [nw("ren\\s+flate"), "clean unbranded surface"],
  [nw("lysne\\s+poser"), "brighten bags"],
  [
    nw("profesjonelt\\s+skandinavisk\\s+linkedin-portrett\\s+av\\s+denne\\s+personen"),
    "professional Scandinavian executive LinkedIn headshot of this person"
  ],
  [nw("denne\\s+personen"), "this person"],
  [nw("vennlig(,\\s*im\xF8tekommende)?"), "warm and approachable"],
  [
    nw("betydelig\\s+dempede\\s+rynker,\\s*jevnere\\s+panne\\s+og\\s+uthvilt\\s+naturlig\\s+hudtekstur"),
    "significantly softened facial wrinkles, smoother forehead, and refreshed natural skin"
  ],
  [
    nw("krystallklar\\s+fokus\\s+p\xE5\\s+\xF8ynene\\s+og\\s+naturlig\\s+lysglimt\\s+i\\s+blikket"),
    "tack-sharp focus on the eyes with natural studio catchlights"
  ],
  [
    nw("velstelt\\s+og\\s+naturlig\\s+h\xE5r\\s+uten\\s+l\xF8se\\s+flisete\\s+h\xE5rstr\xE5"),
    "neatly groomed natural hair without stray flyaway hairs"
  ],
  [
    nw("uten\\s+forstyrrende\\s+lysreflekser\\s+i\\s+eventuelle\\s+brilleglass"),
    "with clean eyeglass lenses free of distracting glare"
  ],
  [
    nw("kan\\s+du\\s+fjerne\\s+(en\\s+)?(st\xF8rre\\s+del\\s+av\\s+|mange\\s+av\\s+|alle\\s+)?rynke(r|ne)?"),
    "significantly smooth and reduce facial wrinkles, forehead lines, crow\u2019s feet, and under-eye creases for a refreshed natural look"
  ],
  [
    nw("(fjern(e)?|demp(e)?|reduser(e)?|glatt(e)?\\s+ut)\\s+(en\\s+)?(st\xF8rre\\s+del\\s+av\\s+|mange\\s+av\\s+|alle\\s+)?rynke(r|ne)?"),
    "significantly smooth and reduce facial wrinkles, forehead lines, crow\u2019s feet, and under-eye creases for a refreshed natural look"
  ],
  [nw("rynke(r|ne)?"), "facial wrinkles, forehead lines, and crow\u2019s feet"],
  [nw("glatt(ere)?\\s+hud|jevn(ere)?\\s+hud"), "smooth even rejuvenated skin"],
  [nw("poser\\s+under\\s+\xF8ynene|m\xF8rke\\s+ringer"), "under-eye bags and dark circles"],
  [nw("dobbelthake(n)?"), "defined clean jawline"],
  [nw("varmere\\s+smil"), "warmer approachable natural smile"],
  [nw("uten\\s+slips"), "open collar without necktie"],
  [nw("slips(et)?"), "necktie"],
  [nw("dressjakke(n)?|blazer"), "tailored blazer suit jacket"],
  [nw("skjorte(n)?"), "crisp dress shirt"],
  [nw("brilleglass(ene)?|briller"), "eyeglasses"],
  [nw("fjern(e)?"), "remove"],
  [nw("bytt\\s+antrekk|bytt\\s+kl\xE6r"), "change outfit"],
  // Natur, Vær & Steder
  [nw("nordlys(et)?"), "luminous green and violet aurora borealis"],
  [nw("solnedgang(en)?"), "dramatic golden sunset"],
  [nw("soloppgang(en)?"), "crisp misty sunrise"],
  [nw("midnattssol"), "golden arctic midnight sun"],
  [nw("bl\xE5time(n)?"), "arctic blue hour twilight"],
  [nw("skumring(en)?"), "atmospheric dusk twilight"],
  [nw("kveldslys"), "warm evening light"],
  [nw("morgenlys"), "golden morning sunlight"],
  [nw("sollys"), "natural sunlight"],
  [nw("m\xE5neskinn"), "silver moonlight"],
  [nw("m\xE5ne(n)?"), "moon"],
  [nw("stjernehimmel"), "starry night sky"],
  [nw("himmel(en)?"), "sky"],
  [nw("sky(er|ene)?"), "atmospheric clouds"],
  [nw("regnv\xE6r"), "rainfall with wet reflections and raindrops"],
  [nw("regn(er)?"), "rain"],
  [nw("lyn\\s+og\\s+torden|tordenv\xE6r"), "dramatic thunderstorm with lightning"],
  [nw("sn\xF8storm"), "swirling blizzard snow"],
  [nw("sn\xF8dekt(e)?"), "snow-covered"],
  [nw("sn\xF8(en)?"), "crisp snow"],
  [nw("is(en)?|isbre"), "glacial ice"],
  [nw("t\xE5ke(te)?"), "drifting atmospheric mist"],
  [nw("fjord(en|er)?"), "deep dramatic Norwegian fjord"],
  [nw("fjellvei"), "winding mountain road"],
  [nw("fjellkam"), "rugged alpine ridge"],
  [nw("fjell(topper|topp|ene|et)?"), "rugged mountains"],
  [nw("fossefall|foss(en)?"), "cascading waterfall"],
  [nw("elv(en|a)?"), "crystal clear river"],
  [nw("innsj\xF8|vann(et)?"), "calm reflective lake"],
  [nw("hav(et)?|sj\xF8(en)?"), "ocean waves"],
  [nw("strand(en|a)?"), "sandy beach shoreline"],
  [nw("\xF8y(a|er)?"), "coastal island"],
  [nw("skog(en)?"), "lush pine forest"],
  [nw("(et|hvert)\\s+tre"), "a tree"],
  [nw("(av|i)\\s+tre"), "made of wood"],
  [nw("tr\xE6r(ne)?"), "trees"],
  [nw("tre"), "three"],
  [nw("blomst(er|ene)?"), "wildflowers"],
  [nw("eng(a|en)?"), "sunlit meadow"],
  [nw("\xF8rken"), "sand dunes desert"],
  [nw("verdensrommet"), "deep outer space nebula"],
  // By, Bygninger & Kjøretøy
  [nw("by(en)?|storby"), "vibrant city"],
  [nw("gate(n|r)?"), "cobblestone street"],
  [nw("havneby|havn(a|en)?"), "harbor waterfront"],
  [nw("rorbu(er)?"), "red wooden fishermen cabins on stilts"],
  [nw("hytte|t\xF8mmerhytte"), "cozy Nordic timber cabin"],
  [nw("hus(et)?"), "house"],
  [nw("slott(et)?"), "castle"],
  [nw("kirke|stavkirke"), "wooden stave church"],
  [nw("fyrt\xE5rn"), "coastal lighthouse on rocky cliffs"],
  [nw("bro(en)?"), "bridge"],
  [nw("romskip"), "futuristic spacecraft"],
  [nw("sportsbil"), "sleek sports car"],
  [nw("bil(en)?"), "car"],
  [nw("motorsykkel"), "motorcycle"],
  [nw("sykkel"), "bicycle"],
  [nw("tog(et)?"), "train"],
  [nw("fly(et)?"), "aircraft"],
  [nw("treb\xE5t"), "handcrafted wooden boat"],
  [nw("seilb\xE5t"), "sailboat"],
  [nw("b\xE5t(en)?|skip(et)?"), "boat"],
  // Mat, Drikke, Klær & Interiør
  [nw("kanelbolle(r)?"), "artisanal cinnamon bun"],
  [nw("perlesukker"), "pearl sugar"],
  [nw("brunost"), "Norwegian caramel whey cheese"],
  [nw("br\xF8d"), "crusty artisan bread"],
  [nw("kake"), "pastry cake"],
  [nw("mat"), "gourmet food"],
  [nw("kaffekopp"), "ceramic coffee cup"],
  [nw("kaffe"), "coffee"],
  [nw("kaffebrenneri"), "specialty coffee roastery"],
  [nw("parfymeflaske"), "luxury glass perfume bottle"],
  [nw("klokke|armb\xE5ndsur"), "luxury mechanical wristwatch"],
  [nw("messingkork"), "brushed brass cap"],
  [nw("skiferstein"), "wet dark slate stone"],
  [nw("vanndr\xE5per"), "water droplets"],
  [nw("trebord"), "rustic oak table"],
  [nw("bord(et)?"), "table"],
  [nw("stol(en)?"), "chair"],
  [nw("stue(n)?"), "living room interior"],
  [nw("kj\xF8kken(et)?"), "kitchen interior"],
  [nw("soverom"), "bedroom interior"],
  [nw("peis(en|ild)?"), "glowing fireplace"],
  [nw("stearinlys"), "warm candlelight"],
  [nw("vindu(et)?"), "window"],
  [nw("glassflater"), "floor-to-ceiling glass"],
  [nw("ullgenser|genser"), "knitted wool sweater"],
  [nw("jakke"), "jacket"],
  [nw("kjole"), "flowing dress"],
  [nw("skjerf"), "woven scarf"],
  // Farger, Adjektiver & Kunstuttrykk
  [nw("r\xF8d(t|e)?"), "crimson red"],
  [nw("bl\xE5(tt|e)?"), "deep blue"],
  [nw("gr\xF8nn(t|e)?"), "emerald green"],
  [nw("gul(t|e)?"), "golden yellow"],
  [nw("hvit(t|e)?"), "crisp white"],
  [nw("svart(e)?|sort(e)?"), "matte black"],
  [nw("m\xF8rk(t|e)?"), "dark moody"],
  [nw("lys(t|e|ende)?"), "glowing luminous"],
  [nw("gyllen(t|e)?|gull"), "warm golden"],
  [nw("s\xF8lv"), "brushed silver"],
  [nw("vakker(t|re)?|nydelig"), "breathtaking"],
  [nw("dramatisk(e)?"), "dramatic"],
  [nw("koselig(e)?"), "cozy warm"],
  [nw("moderne"), "contemporary minimalist"],
  [nw("\xE5r\\s+gam(mel|melt|le)"), "year old"],
  [nw("gammel(t|le)?|antikk"), "weathered vintage"],
  [nw("stor(t|e)?|mektig"), "grand"],
  [nw("liten|lite|sm\xE5"), "small delicate"],
  [nw("magisk(e)?|eventyrlig(e)?"), "enchanted magical"],
  [nw("futuristisk(e)?"), "futuristic sci-fi"],
  [nw("fotorealistisk(e)?"), "ultra-photorealistic"],
  [nw("n\xE6rbilde"), "detailed close-up"],
  [nw("akvarell"), "fine-art watercolor"],
  [nw("oljemaleri"), "impasto oil painting"],
  [nw("blyantskisse"), "graphite pencil sketch"],
  [nw("plakat"), "editorial graphic poster"],
  // Verb & Preposisjoner
  [nw("l\xF8per|l\xF8pende"), "running"],
  [nw("g\xE5r|g\xE5ende"), "walking"],
  [nw("st\xE5r|st\xE5ende"), "standing"],
  [nw("sitter|sittende"), "sitting"],
  [nw("kj\xF8rer|kj\xF8rende"), "driving"],
  [nw("flyr|flyvende"), "flying"],
  [nw("leser"), "reading"],
  [nw("spiser"), "eating"],
  [nw("drikker"), "drinking"],
  [nw("ser\\s+utover"), "looking out over"],
  [nw("som\\s+er"), "that is"],
  [nw("som"), "that"],
  [nw("utenfor"), "outside"],
  [nw("inne\\s+i"), "inside"],
  [nw("p\xE5\\s+en|p\xE5\\s+ei|p\xE5\\s+et"), "on a"],
  [nw("p\xE5"), "on"],
  [nw("i\\s+en|i\\s+ei|i\\s+et"), "in a"],
  [nw("i"), "in"],
  [nw("ved\\s+en|ved\\s+et"), "by a"],
  [nw("ved"), "by"],
  [nw("langs"), "along"],
  [nw("under"), "beneath"],
  [nw("over"), "above"],
  [nw("foran"), "in front of"],
  [nw("bak"), "behind"],
  [nw("mellom"), "between"],
  [nw("gjennom"), "through"],
  [nw("rundt"), "around"],
  [nw("fra"), "from"],
  [nw("til"), "to"],
  [nw("og"), "and"],
  [nw("med"), "with"],
  [nw("uten"), "without"],
  [nw("en|ei|et"), "a"]
];
var NORWEGIAN_INDICATOR_WORDS = nw(
  "en|ei|et|p\xE5|med|og|av|foran|bak|utenfor|ung|dame|kvinne|mann|jente|gutt|hund|katt|operaen|oslo|solnedgang|regnv\xE6r|nordlys|portrett|n\xE6rbilde|fjell|fjord|hytte|bilde|farger|lys|skog|strand|til|fra|uten|ikke|som|jeg|meg|skal|fjern|fjerne|bytt|endre|legg|sett|behold|hvit|hvitt|svart|gul|gult|brun|bil|bilen"
);

// agents/studio-graph/intentParser.ts
var REPLACE_PERSON_RE = new RegExp("(?<!\\p{L})(?:bytt(?:e)?(?:\\s+ut)?|skift(?:e)?\\s+ut|erstatt(?:e)?|replace|swap(?:\\s+out)?)\\s+(?:the\\s+)?(?:henne|ham|han|hun|meg|oss|dem|personen|mannen|kvinnen|kvinna|dama|damen|jenta|jenten|gutten|barnet|her|him|me|them|person|man|woman|girl|boy|child)\\s+(?:med|til|mot|with|for|by)(?!\\p{L})", "iu");

// agents/studio-graph/executeStudioGraph.ts
var STUDIO_RUNTIME_BLUEPRINT = {
  id: "studio-runtime-graph",
  title: "Runtime Bilde-Agentgraf (Studio Pipeline)",
  subtitle: "6 spesialiserte AI-agenter som transformerer en kort norsk id\xE9 til et ferdig kalibrert mesterbilde",
  version: "2.4.0",
  nodes: [
    {
      id: "intent_analyst",
      order: 1,
      name: "Intensjons- & Sjanger-analytiker",
      role: "Semantisk motiv-, spr\xE5k- og typografideteksjon",
      category: "analysis",
      description: "Analyserer brukerens beskrivelse p\xE5 norsk eller engelsk, identifiserer hovedmotiv, ansikt/hender, geografisk kontekst og eventuell eksakt tekst som skal staves i bildet.",
      systemDirective: "Parse user prompt intent, language (NO/EN), human anatomy sensitivity, and quoted typography strings before creative expansion.",
      inputs: ["Bruker-prompt (NO/EN)", "Valgt sjanger", "Referansebilde-status"],
      outputs: ["Motiv-profil", "Spr\xE5k-tag", "Typografi-krav", "Anatomi-vakt"],
      position: { x: 60, y: 150 }
    },
    {
      id: "prompt_director",
      order: 2,
      name: "Magisk Prompt-regiss\xF8r",
      role: "Norsk \u2192 Studio Engelsk regi & komposisjon",
      category: "creative",
      description: "Oversetter og beriker korte norske setninger til presise engelsk-spr\xE5klige diffusjons-tokens strukturert etter Motiv \u2192 Milj\xF8 \u2192 Materialitet \u2192 Stemning, uten \xE5 miste norske stedsnavn.",
      systemDirective: "Expand concise Norwegian prompts into structured studio art direction while preserving Nordic cultural/geographic authenticity and quoted text.",
      inputs: ["Motiv-profil", "Magisk Prompt (Av/P\xE5)"],
      outputs: ["Strukturert Kjerne-prompt", "Komposisjonsanker"],
      position: { x: 330, y: 70 }
    },
    {
      id: "optics_engineer",
      order: 3,
      name: "Optikk-, Lys- & Stil-ingeni\xF8r",
      role: "Virtuelt kamera, linsefysikk og negativt skjold",
      category: "optics",
      description: "Injiserer fysisk korrekt optikk (f.eks. Leica 85mm f/1.4, Hasselblad 24mm, 100mm Makro) og lyssetting for foto, eller autentiske pensel-/3D-/vektor-parametre for kunst og design.",
      systemDirective: "Bind genre-authentic optical physics or artistic medium tokens and compile targeted anti-artifact negative prompts.",
      inputs: ["Strukturert Kjerne-prompt", "Linsevalg", "Lyssetting", "Sjanger"],
      outputs: ["Master-Prompt", "Kompilert Negativ Prompt", "Fargeprofil (LUT)"],
      position: { x: 330, y: 245 }
    },
    {
      id: "cost_model_router",
      order: 4,
      name: "\xD8konomi- & Modell-ruter",
      role: "Pay-as-you-go modellvalg & NOK-kalkyle",
      category: "routing",
      description: "Velger optimal bilde-motor ut fra kvalitetsniv\xE5 (0 kr Gratis, 4 \xF8re Utkast, 38 \xF8re Studio HD, 42 \xF8re 4K), bildeformat og tekstkrav \u2013 med full pristransparens f\xF8r kj\xF8ring.",
      systemDirective: "Route synthesis to lowest-cost model meeting quality & typography constraints; compute exact pixel geometry and NOK/\xF8re unit cost.",
      inputs: ["Kvalitetsniv\xE5", "Bildeformat", "Typografi-krav", "Tilgjengelige API-n\xF8kler"],
      outputs: ["Valgt AI-modell", "Oppl\xF8sning (px)", "Eksakt pris (\xF8re/kr)", "Seed"],
      position: { x: 610, y: 150 }
    },
    {
      id: "synthesis_worker",
      order: 5,
      name: "Syntese- & Diffusjonsmotor",
      role: "Parallell bildegenerering med feilsikker fallback",
      category: "synthesis",
      description: "Utf\xF8rer selve bildesyntesen mot valgt tilbyder (fal.ai, Together eller innebygd Gratis FLUX Cloud) med automatisk h\xF8ykvalitets fallback.",
      systemDirective: "Execute diffusion inference across selected provider adapter with deterministic seed tracking and latency telemetry.",
      inputs: ["Master-Prompt", "Valgt AI-modell", "Oppl\xF8sning & Seed"],
      outputs: ["R\xE5bilde-buffer (HD)", "Genereringstid (ms)"],
      position: { x: 885, y: 70 }
    },
    {
      id: "quality_critic",
      order: 6,
      name: "Kvalitetskritiker & M\xF8rkerom",
      role: "Visuell verifisering, farge-LUT & 4K-oppskalering",
      category: "critic",
      description: "Evaluerer kontrast, skarphet og sjanger-trofasthet, foresl\xE5r tilpasset fargeprofil i M\xF8rkerommet, og klargj\xF8r 1-klikks oppgradering fra 4-\xF8res utkast til Studio HD / 4K.",
      systemDirective: "Score visual coherence, attach recommended non-destructive Darkroom LUT, and expose 1-click seed-locked HD/4K upgrade path.",
      inputs: ["R\xE5bilde-buffer (HD)", "Sjanger-m\xE5l", "Kvalitetsniv\xE5"],
      outputs: ["Verifisert Studio-bilde", "Kvalitetsscore", "Oppgraderingssti (4K)"],
      position: { x: 885, y: 245 }
    }
  ],
  edges: [
    { id: "e1", from: "intent_analyst", to: "prompt_director", label: "Semantisk kontekst" },
    { id: "e2", from: "intent_analyst", to: "optics_engineer", label: "Motiv- & anatomiflagg" },
    { id: "e3", from: "prompt_director", to: "optics_engineer", label: "Engelsk regi-prompt" },
    { id: "e4", from: "optics_engineer", to: "cost_model_router", label: "Master-prompt + optikk" },
    { id: "e5", from: "cost_model_router", to: "synthesis_worker", label: "Modell + px + seed" },
    { id: "e6", from: "synthesis_worker", to: "quality_critic", label: "Syntetisert bilde" },
    {
      id: "e7",
      from: "quality_critic",
      to: "cost_model_router",
      label: "1-klikks Utkast \u2192 HD/4K loop",
      conditional: true
    }
  ]
};
var NON_PHOTO_RE = new RegExp("(?<!\\p{L})(?:tegn|tegne|\\p{L}*tegning(?:en)?|tegnet|tegneserie\\p{L}*|tegnefilm\\p{L}*|\\p{L}*skisse(?:n)?|akvarell\\p{L}*|\\p{L}*maleri(?:et)?|illustrasjon(?:en)?|illustrert|animasjon\\p{L}*|anime|karikatur\\p{L}*|pikselkunst|logo(?:en)?|drawing|sketch|watercolou?r|painting|illustration|cartoon|comic|pixel\\s+art)(?!\\p{L})", "iu");

// server/auth.ts
import { createHash, timingSafeEqual } from "crypto";
function accountServer() {
  const url = process.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const publicKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  return url && publicKey ? { url, publicKey } : null;
}
var bearer = (headers) => headers.authorization?.startsWith("Bearer ") ? headers.authorization : null;
function isServerPinConfigured() {
  return Boolean(process.env.STUDIO_ACCESS_CODE?.trim());
}
var digest = (text) => createHash("sha256").update(text).digest();
var isPinCorrect = (pin) => isServerPinConfigured() && typeof pin === "string" && timingSafeEqual(digest(pin.trim()), digest(process.env.STUDIO_ACCESS_CODE.trim()));
function pinFromHeaders(headers) {
  const raw = headers["x-studio-pin"] || headers["x-studio-access-code"];
  return Array.isArray(raw) ? raw[0] : raw;
}
async function isApprovedMember(authorization) {
  const server = accountServer();
  if (!server) return false;
  try {
    const res = await fetch(`${server.url}/rest/v1/rpc/is_approved_member`, {
      method: "POST",
      headers: { apikey: server.publicKey, Authorization: authorization, "Content-Type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(4e3)
    });
    return res.ok && await res.json() === true;
  } catch (error) {
    console.error("Godkjenning:", error instanceof Error ? error.message : error);
    return false;
  }
}
async function mayUseServerKeys(headers, pin) {
  if (!Object.values(getServerKeyConfig()).some(Boolean) && !process.env.HORDE_API_KEY?.trim()) return false;
  if (isPinCorrect(pin)) return true;
  if (!accountServer()) return !isServerPinConfigured();
  const authorization = bearer(headers);
  return authorization ? isApprovedMember(authorization) : false;
}
function getServerKeyConfig() {
  return {
    fal: Boolean(process.env.FAL_KEY),
    hf: Boolean(process.env.HF_TOKEN),
    together: Boolean(process.env.TOGETHER_API_KEY),
    openai: Boolean(process.env.OPENAI_API_KEY),
    gemini: Boolean(process.env.GEMINI_API_KEY)
  };
}
var NO_KEYS = { fal: false, hf: false, together: false, openai: false, gemini: false };
async function describeServerKeys(headers) {
  const pin = pinFromHeaders(headers);
  const allowed = await mayUseServerKeys(headers, pin);
  const unlocked = allowed || !isServerPinConfigured() || isPinCorrect(pin);
  return {
    pinProtected: isServerPinConfigured(),
    pinAuthorized: unlocked,
    // Eldre utgaver av nettsiden leser pinValid.
    pinValid: unlocked,
    serverKeysConfigured: allowed ? getServerKeyConfig() : NO_KEYS,
    serverKeysVisible: allowed
  };
}

// server/kvStore.ts
var UPSTASH_TIMEOUT_MS = 800;
function getUpstashConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return { url, token };
}
function upstashConfigured() {
  return getUpstashConfig() !== null;
}
var warned = false;
function warnUpstashOnce(err) {
  if (warned) return;
  warned = true;
  const msg = err instanceof Error ? err.message : String(err);
  console.warn(
    `[kvStore] Upstash utilgjengelig (${msg}). Faller tilbake til minnebasert lagring (best effort).`
  );
}
async function upstashPipeline(commands, timeoutMs = UPSTASH_TIMEOUT_MS) {
  const cfg = getUpstashConfig();
  if (!cfg) throw new Error("Upstash er ikke konfigurert");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(commands),
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length !== commands.length) {
      throw new Error("Uventet svar fra Upstash");
    }
    for (const item of data) {
      if (item && typeof item.error === "string") throw new Error(`Upstash: ${item.error}`);
    }
    return data.map((item) => item?.result);
  } finally {
    clearTimeout(timer);
  }
}
async function upstashIncrWindow(key, windowMs) {
  const [count, , pttl] = await upstashPipeline([
    ["INCR", key],
    ["PEXPIRE", key, windowMs, "NX"],
    ["PTTL", key]
  ]);
  let ttlMs = Number(pttl);
  if (!Number.isFinite(ttlMs) || ttlMs < 0) {
    await upstashPipeline([["PEXPIRE", key, windowMs]]);
    ttlMs = windowMs;
  }
  return { count: Number(count), ttlMs };
}
async function upstashPeekWindow(key) {
  const [value, pttl] = await upstashPipeline([
    ["GET", key],
    ["PTTL", key]
  ]);
  const ttl = Number(pttl);
  return { count: Number(value) || 0, ttlMs: Number.isFinite(ttl) && ttl > 0 ? ttl : 0 };
}

// server/rateLimit.ts
function createWindowLimiter(opts) {
  const { max, windowMs } = opts;
  const maxKeys = opts.maxKeys ?? 1e4;
  const hits = /* @__PURE__ */ new Map();
  let lastPrune = 0;
  function prune(now) {
    if (now - lastPrune < Math.min(windowMs, 6e4) && hits.size < maxKeys) return;
    lastPrune = now;
    for (const [key, stamps] of hits) {
      const fresh = stamps.filter((t) => now - t < windowMs);
      if (fresh.length === 0) hits.delete(key);
      else hits.set(key, fresh);
    }
    while (hits.size >= maxKeys) {
      const oldest = hits.keys().next().value;
      if (oldest === void 0) break;
      hits.delete(oldest);
    }
  }
  function state(key, now) {
    const stamps = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (stamps.length >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((stamps[0] + windowMs - now) / 1e3));
      return { stamps, result: { ok: false, retryAfterSec } };
    }
    return { stamps, result: { ok: true } };
  }
  return {
    hit(key, now = Date.now()) {
      prune(now);
      const { stamps, result } = state(key, now);
      if (!result.ok) {
        hits.set(key, stamps);
        return result;
      }
      stamps.push(now);
      hits.set(key, stamps);
      return result;
    },
    peek(key, now = Date.now()) {
      return state(key, now).result;
    },
    size: () => hits.size
  };
}
function envInt(name, fallback) {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}
var POST_MAX = envInt("RATE_LIMIT_POST_PER_MIN", 60);
var POST_WINDOW_MS = 6e4;
var PIN_MAX = envInt("RATE_LIMIT_PIN_FAILS", 8);
var PIN_WINDOW_MS = 10 * 6e4;
var postLimiter = createWindowLimiter({ max: POST_MAX, windowMs: POST_WINDOW_MS });
var pinFailLimiter = createWindowLimiter({ max: PIN_MAX, windowMs: PIN_WINDOW_MS });
function getClientIp(headers, socketAddress) {
  const one = (value) => (Array.isArray(value) ? value[0] : value)?.trim();
  if (process.env.VERCEL) {
    const real = one(headers?.["x-real-ip"]) || one(headers?.["x-forwarded-for"])?.split(",")[0]?.trim();
    if (real) return real;
  } else if (process.env.TRUST_PROXY === "true") {
    const last = one(headers?.["x-forwarded-for"])?.split(",").pop()?.trim();
    if (last) return last;
  }
  return socketAddress || "unknown";
}
var PIN_LIMIT_MESSAGE = "For mange fors\xF8k med feil kode. Vent litt og pr\xF8v igjen.";
function checkPinAttemptOnly(ip, pin) {
  const blocked = pinFailLimiter.peek(ip);
  if (!blocked.ok) return { ...blocked, errorMessage: PIN_LIMIT_MESSAGE };
  if (pin && pin.trim() && isServerPinConfigured() && !isPinCorrect(pin)) {
    pinFailLimiter.hit(ip);
  }
  return { ok: true };
}
function retryAfter(ttlMs, fallbackMs) {
  return Math.max(1, Math.ceil((ttlMs > 0 ? ttlMs : fallbackMs) / 1e3));
}
function pinIsWrong(pin) {
  return Boolean(pin && pin.trim() && isServerPinConfigured() && !isPinCorrect(pin));
}
async function checkPinAttemptOnlyAsync(ip, pin) {
  if (!upstashConfigured()) return checkPinAttemptOnly(ip, pin);
  try {
    const pinState = await upstashPeekWindow(`imagecreator:rl:pin:${ip}`);
    if (pinState.count >= PIN_MAX) {
      return {
        ok: false,
        retryAfterSec: retryAfter(pinState.ttlMs, PIN_WINDOW_MS),
        errorMessage: PIN_LIMIT_MESSAGE
      };
    }
    if (pinIsWrong(pin)) await upstashIncrWindow(`imagecreator:rl:pin:${ip}`, PIN_WINDOW_MS);
    return { ok: true };
  } catch (err) {
    warnUpstashOnce(err);
    return checkPinAttemptOnly(ip, pin);
  }
}

// server/vercel/httpUtil.ts
var MAX_BODY_BYTES = 8 * 1024 * 1024;
function sendJson(res, statusCode, payload) {
  const jsonStr = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(jsonStr);
}
async function rejectPinGuessing(req, res) {
  const verdict = await checkPinAttemptOnlyAsync(
    getClientIp(req.headers, req.socket?.remoteAddress),
    pinFromHeaders(req.headers)
  );
  if (verdict.ok !== false) return false;
  res.setHeader("Retry-After", String(verdict.retryAfterSec));
  sendJson(res, 429, { ok: false, code: "rate_limited", errorMessage: verdict.errorMessage });
  return true;
}

// server/vercel/health.ts
async function handler(req, res) {
  if (await rejectPinGuessing(req, res)) return;
  sendJson(res, 200, {
    status: "ok",
    service: "ImageCreator Pro Studio",
    studioGraphVersion: STUDIO_RUNTIME_BLUEPRINT.version,
    builderGraphVersion: APP_BUILDER_BLUEPRINT.version,
    agentGraphs: ["app-builder-graph", "studio-runtime-graph"],
    ...await describeServerKeys(req.headers),
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
}
export {
  handler as default
};
