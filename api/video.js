// Auto-bundled ESM Serverless Function for Vercel (zero relative .ts imports)

// server/auth.ts
import { createHash, timingSafeEqual } from "crypto";
function isServerPinConfigured() {
  return Boolean(process.env.STUDIO_ACCESS_CODE?.trim());
}
function allowUnprotectedServerKeys() {
  return process.env.ALLOW_UNPROTECTED_SERVER_KEYS?.trim().toLowerCase() === "true";
}
function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest();
}
function pinMatches(providedPin) {
  const required = process.env.STUDIO_ACCESS_CODE?.trim();
  if (!required || !providedPin) return false;
  return timingSafeEqual(sha256(providedPin.trim()), sha256(required));
}
function isRequestPinAuthorized(providedPin) {
  if (!isServerPinConfigured()) return allowUnprotectedServerKeys();
  return pinMatches(providedPin);
}
var SERVER_KEY_ENV = {
  fal: "FAL_KEY",
  hf: "HF_TOKEN",
  together: "TOGETHER_API_KEY",
  openai: "OPENAI_API_KEY",
  gemini: "GEMINI_API_KEY"
};
function resolveServerKey(name, providedPin) {
  const value = process.env[SERVER_KEY_ENV[name]]?.trim() || "";
  if (!value) return "";
  if (name === "hf" && !isServerPinConfigured()) return value;
  return isRequestPinAuthorized(providedPin) ? value : "";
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

// server/budget.ts
var DEFAULT_DAILY_BUDGET_NOK = 50;
var BUDGET_EXHAUSTED_MESSAGE = "Dagens budsjett for serverens betalte n\xF8kler er brukt opp. Legg inn din egen API-n\xF8kkel i \xD8konomi & Motorer, bytt til Gratis Studio, eller pr\xF8v igjen i morgen (nullstilles ved midnatt UTC).";
var COST_ESTIMATE_NOK = {
  /** fal.ai BiRefNet (~2 øre). */
  removeBg: 0.02,
  /** fal.ai LTX-Video (~1,60 kr / 5 sek, jf. VideoStudioView). */
  videoLtx: 1.6,
  /** fal.ai Kling 2.6 Pro (~3,80 kr / 5 sek, jf. VideoStudioView). */
  videoKling: 3.8,
  /** Vision-kritiker (Gemini Flash / gpt-4o-mini): svært billig, men konservativt estimat. */
  critic: 0.05,
  /** Brukes når et betalt bildekall har nivå med kostnad 0 (f.eks. gratisnivå + eksplisitt leverandør). */
  imageFallback: 0.42
};
function getBudgetLimitNok() {
  const raw = process.env.SERVER_DAILY_BUDGET_NOK?.trim().toLowerCase();
  if (raw === void 0 || raw === "") return DEFAULT_DAILY_BUDGET_NOK;
  if (raw === "off" || raw === "false" || raw === "av") return 0;
  const n = Number(raw.replace(",", "."));
  if (!Number.isFinite(n)) return DEFAULT_DAILY_BUDGET_NOK;
  return n > 0 ? n : 0;
}
function utcDayKey(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}
var memorySpentOre = /* @__PURE__ */ new Map();
function memoryGet(day) {
  for (const k of memorySpentOre.keys()) if (k !== day) memorySpentOre.delete(k);
  return memorySpentOre.get(day) || 0;
}
var redisKey = (day) => `imagecreator:budget:${day}`;
var KEY_TTL_MS = 48 * 3600 * 1e3;
async function getSpentNok(now = Date.now()) {
  const day = utcDayKey(now);
  if (upstashConfigured()) {
    try {
      const [value] = await upstashPipeline([["GET", redisKey(day)]]);
      return (Number(value) || 0) / 100;
    } catch (err) {
      warnUpstashOnce(err);
    }
  }
  return memoryGet(day) / 100;
}
async function addSpendNok(nok, now = Date.now()) {
  if (!(nok > 0) || getBudgetLimitNok() === 0) return;
  const ore = Math.ceil(nok * 100);
  const day = utcDayKey(now);
  if (upstashConfigured()) {
    try {
      await upstashPipeline([
        ["INCRBY", redisKey(day), ore],
        ["PEXPIRE", redisKey(day), KEY_TTL_MS]
      ]);
      return;
    } catch (err) {
      warnUpstashOnce(err);
    }
  }
  memorySpentOre.set(day, memoryGet(day) + ore);
}
async function isBudgetExhausted(now = Date.now()) {
  const limit = getBudgetLimitNok();
  if (limit === 0) return false;
  return await getSpentNok(now) >= limit;
}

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
function enrichNorwegianLandmarks(translatedEnglish, originalPrompt) {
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
  return result.replace(/\s+/g, " ").trim();
}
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
  [
    nw("skandinavisk\\s+kontor(milj\xF8)?|nordisk\\s+kontor(milj\xF8)?"),
    "bright modern Scandinavian office"
  ],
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
  [nw("barn(a|et)?"), "child"],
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
    nw(
      "betydelig\\s+dempede\\s+rynker,\\s*jevnere\\s+panne\\s+og\\s+uthvilt\\s+naturlig\\s+hudtekstur"
    ),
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
    nw(
      "kan\\s+du\\s+fjerne\\s+(en\\s+)?(st\xF8rre\\s+del\\s+av\\s+|mange\\s+av\\s+|alle\\s+)?rynke(r|ne)?"
    ),
    "significantly smooth and reduce facial wrinkles, forehead lines, crow\u2019s feet, and under-eye creases for a refreshed natural look"
  ],
  [
    nw(
      "(fjern(e)?|demp(e)?|reduser(e)?|glatt(e)?\\s+ut)\\s+(en\\s+)?(st\xF8rre\\s+del\\s+av\\s+|mange\\s+av\\s+|alle\\s+)?rynke(r|ne)?"
    ),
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
  [nw("tre|tr\xE6r(ne)?"), "trees"],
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
  "en|ei|et|p\xE5|med|og|av|foran|bak|utenfor|ung|dame|kvinne|mann|jente|gutt|hund|katt|operaen|oslo|solnedgang|regnv\xE6r|nordlys|portrett|n\xE6rbilde|fjell|fjord|hytte|bilde|farger|lys|skog|strand"
);
function detectPromptLanguage(input) {
  const hasNoChars = /[æøåÆØÅ]/.test(input);
  const hasNoWords = NORWEGIAN_INDICATOR_WORDS.test(input);
  NORWEGIAN_INDICATOR_WORDS.lastIndex = 0;
  const hasEnWords = /\b(the|with|cinematic|portrait|lighting|mountain|sunset|standing|wearing)\b/i.test(input);
  if ((hasNoChars || hasNoWords) && hasEnWords) return "mixed";
  if (hasNoChars || hasNoWords) return "no";
  return "en";
}
function translateNorwegianConceptToStudioEnglish(rawPrompt) {
  const placeholders = [];
  let working = rawPrompt.replace(/(«[^»]+»|"[^"]+"|'[^']+')/g, (match) => {
    placeholders.push(match);
    return `__QUOTE_${placeholders.length - 1}__`;
  });
  for (const [pattern, replacement] of NORWEGIAN_VISUAL_LEXICON) {
    pattern.lastIndex = 0;
    working = working.replace(pattern, replacement);
  }
  working = enrichNorwegianLandmarks(working, rawPrompt);
  working = working.replace(/__QUOTE_(\d+)__/g, (_, idx) => placeholders[Number(idx)] ?? "");
  return working.replace(/\s+/g, " ").trim();
}

// server/translate.ts
function stripNorwegianCommandPrefix(input) {
  return input.trim().replace(
    /^(kan\s+du\s+)?(vær\s+så\s+snill\s+og\s+)?(lage?|generere?|tegne?|vise?|skape?|male?|ta)(\s+meg)?(\s+(et|en|ei))?(\s+(flott|fint|kult|nydelig|realistisk|fotorealistisk|skarpt))?(\s+(bilde|foto|fotografi|illustrasjon|maleri|portrett|design))?\s+(av|med|fra|over)\s+/iu,
    ""
  ).replace(/^(et|en|ei)\s+(bilde|foto|fotografi)\s+(av|fra|med)\s+/iu, "").trim();
}
async function fetchJsonWithTimeout(url, timeoutMs = 3500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 ImageCreatorStudio/1.4",
        Accept: "application/json"
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}
async function translateNorwegianSubjectServer(rawPrompt) {
  const stripped = stripNorwegianCommandPrefix(rawPrompt);
  if (!stripped) return "scenic Norwegian landscape";
  const lang = detectPromptLanguage(rawPrompt);
  if (lang === "en") {
    return enrichNorwegianLandmarks(stripped, rawPrompt);
  }
  const quotes = [];
  const masked = stripped.replace(/(«[^»]+»|"[^"]+"|'[^']+')/g, (m) => {
    quotes.push(m.replace(/[«»]/g, '"'));
    return `__Q${quotes.length - 1}__`;
  });
  const finalize = (englishText) => {
    const withLandmarks = enrichNorwegianLandmarks(englishText, rawPrompt);
    return withLandmarks.replace(/__Q(\d+)__/gi, (_, i) => quotes[Number(i)] ?? "");
  };
  try {
    const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=no&tl=en&dt=t&q=${encodeURIComponent(
      masked
    )}`;
    const data = await fetchJsonWithTimeout(gtxUrl, 3200);
    if (Array.isArray(data) && Array.isArray(data[0])) {
      const joined = data[0].map((seg) => Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : "").join("").trim();
      if (joined.length > 1) {
        return finalize(joined);
      }
    }
  } catch {
  }
  try {
    const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      masked
    )}&langpair=no|en`;
    const mmData = await fetchJsonWithTimeout(mmUrl, 3500);
    const txt = mmData?.responseData?.translatedText?.trim();
    if (txt && txt.length > 1 && !txt.includes("MYMEMORY WARNING")) {
      return finalize(txt);
    }
  } catch {
  }
  return finalize(translateNorwegianConceptToStudioEnglish(masked));
}

// server/studioTools.ts
async function fetchWithTimeout(url, init = {}, timeoutMs = 35e3) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
async function executeImageToVideo(input) {
  const translatedMotionPrompt = await translateNorwegianSubjectServer(
    input.motionPrompt || "subtle cinematic camera push-in, natural atmospheric movement"
  );
  if (input.engine === "cinema_free") {
    return {
      ok: false,
      allowBrowserFallback: true,
      translatedMotionPrompt
    };
  }
  const falKey = input.falKey?.trim() || resolveServerKey("fal", input.accessPin) || "";
  const falIsServerKey = Boolean(falKey) && !input.falKey?.trim();
  if (falKey && falIsServerKey && (input.engine === "kling_fal" || input.engine === "ltx_fal") && await isBudgetExhausted()) {
    return {
      ok: false,
      allowBrowserFallback: true,
      translatedMotionPrompt,
      code: "budget_exceeded",
      errorMessage: BUDGET_EXHAUSTED_MESSAGE
    };
  }
  if (falKey && (input.engine === "kling_fal" || input.engine === "ltx_fal")) {
    try {
      if (input.engine === "kling_fal") {
        const klingRes = await fetchWithTimeout(
          "https://fal.run/fal-ai/kling-video/v2.6/pro/image-to-video",
          {
            method: "POST",
            headers: {
              Authorization: `Key ${falKey}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              start_image_url: input.imageDataUrl,
              prompt: translatedMotionPrompt,
              duration: "5",
              cfg_scale: 0.5
            })
          },
          52e3
        );
        if (klingRes.ok) {
          const kd = await klingRes.json();
          if (kd?.video?.url) {
            if (falIsServerKey) await addSpendNok(COST_ESTIMATE_NOK.videoKling);
            return {
              ok: true,
              videoUrl: kd.video.url,
              translatedMotionPrompt,
              providerUsed: "fal.ai \xB7 Kling 2.6 Pro Video",
              costNok: 3.8
            };
          }
        }
      }
      const ltxRes = await fetchWithTimeout(
        "https://fal.run/fal-ai/ltx-video/image-to-video",
        {
          method: "POST",
          headers: {
            Authorization: `Key ${falKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            image_url: input.imageDataUrl,
            prompt: translatedMotionPrompt,
            num_inference_steps: 30,
            guidance_scale: 3
          })
        },
        48e3
      );
      if (ltxRes.ok) {
        const ld = await ltxRes.json();
        if (ld?.video?.url) {
          if (falIsServerKey) await addSpendNok(COST_ESTIMATE_NOK.videoLtx);
          return {
            ok: true,
            videoUrl: ld.video.url,
            translatedMotionPrompt,
            providerUsed: "fal.ai \xB7 LTX-Video AI",
            costNok: 1.6
          };
        }
      }
    } catch (err) {
      return {
        ok: false,
        allowBrowserFallback: true,
        translatedMotionPrompt,
        errorMessage: err instanceof Error ? err.message : "Video-API tidsavbrudd"
      };
    }
  }
  return {
    ok: false,
    allowBrowserFallback: true,
    translatedMotionPrompt
  };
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
var POST_MAX = envInt("RATE_LIMIT_POST_PER_MIN", 30);
var POST_WINDOW_MS = 6e4;
var PIN_MAX = envInt("RATE_LIMIT_PIN_FAILS", 8);
var PIN_WINDOW_MS = 10 * 6e4;
var postLimiter = createWindowLimiter({ max: POST_MAX, windowMs: POST_WINDOW_MS });
var pinFailLimiter = createWindowLimiter({ max: PIN_MAX, windowMs: PIN_WINDOW_MS });
function getClientIp(headers, socketAddress) {
  const xff = headers?.["x-forwarded-for"];
  const raw = Array.isArray(xff) ? xff[0] : xff;
  const first = raw?.split(",")[0]?.trim();
  return first || socketAddress || "unknown";
}
var RATE_LIMIT_MESSAGE = "For mange foresp\xF8rsler. Vent litt og pr\xF8v igjen.";
var PIN_LIMIT_MESSAGE = "For mange feil PIN-fors\xF8k. Vent og pr\xF8v igjen senere.";
function checkPostRequest(ip, pin) {
  const pinBlocked = pinFailLimiter.peek(ip);
  if (!pinBlocked.ok) {
    return { ...pinBlocked, errorMessage: PIN_LIMIT_MESSAGE };
  }
  const general = postLimiter.hit(ip);
  if (!general.ok) return { ...general, errorMessage: RATE_LIMIT_MESSAGE };
  if (pin && pin.trim() && isServerPinConfigured() && !pinMatches(pin)) {
    pinFailLimiter.hit(ip);
  }
  return { ok: true };
}
function retryAfter(ttlMs, fallbackMs) {
  return Math.max(1, Math.ceil((ttlMs > 0 ? ttlMs : fallbackMs) / 1e3));
}
function pinIsWrong(pin) {
  return Boolean(pin && pin.trim() && isServerPinConfigured() && !pinMatches(pin));
}
async function checkPostRequestAsync(ip, pin) {
  if (!upstashConfigured()) return checkPostRequest(ip, pin);
  try {
    const pinState = await upstashPeekWindow(`imagecreator:rl:pin:${ip}`);
    if (pinState.count >= PIN_MAX) {
      return {
        ok: false,
        retryAfterSec: retryAfter(pinState.ttlMs, PIN_WINDOW_MS),
        errorMessage: PIN_LIMIT_MESSAGE
      };
    }
    const general = await upstashIncrWindow(`imagecreator:rl:post:${ip}`, POST_WINDOW_MS);
    if (general.count > POST_MAX) {
      return {
        ok: false,
        retryAfterSec: retryAfter(general.ttlMs, POST_WINDOW_MS),
        errorMessage: RATE_LIMIT_MESSAGE
      };
    }
    if (pinIsWrong(pin)) await upstashIncrWindow(`imagecreator:rl:pin:${ip}`, PIN_WINDOW_MS);
    return { ok: true };
  } catch (err) {
    warnUpstashOnce(err);
    return checkPostRequest(ip, pin);
  }
}

// server/vercel/httpUtil.ts
var MAX_BODY_BYTES = 8 * 1024 * 1024;
async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }
  if (typeof req.body === "string" && req.body.trim().length > 0) {
    if (Buffer.byteLength(req.body, "utf8") > MAX_BODY_BYTES) {
      throw new Error("Request body er for stor.");
    }
    return JSON.parse(req.body);
  }
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
    total += buf.byteLength;
    if (total > MAX_BODY_BYTES) {
      throw new Error("Request body er for stor.");
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}
function sendJson(res, statusCode, payload) {
  const jsonStr = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(jsonStr);
}
async function rejectIfRateLimited(req, res) {
  let body = {};
  try {
    body = await readJsonBody(req);
    req.body = body;
  } catch (error) {
    sendJson(res, 400, {
      ok: false,
      errorMessage: error instanceof Error ? error.message : "Ugyldig foresp\xF8rsel"
    });
    return true;
  }
  const hdr = req.headers?.["x-studio-pin"] || req.headers?.["x-studio-access-code"];
  const pin = typeof body.accessPin === "string" && body.accessPin || (Array.isArray(hdr) ? hdr[0] : hdr);
  const verdict = await checkPostRequestAsync(
    getClientIp(req.headers, req.socket?.remoteAddress),
    pin
  );
  if (verdict.ok === false) {
    res.setHeader("Retry-After", String(verdict.retryAfterSec));
    sendJson(res, 429, { ok: false, code: "rate_limited", errorMessage: verdict.errorMessage });
    return true;
  }
  return false;
}
function rejectIfInvalid(req, res, validate) {
  const errorMessage = validate(req.body ?? {});
  if (!errorMessage) return false;
  sendJson(res, 400, { ok: false, code: "validation", errorMessage });
  return true;
}

// agents/studio-graph/catalog.ts
var GENRES = {
  photorealism: {
    id: "photorealism",
    label: "Fotorealisme Master",
    shortLabel: "Fotorealisme",
    tagline: "Uskillelig fra ekte fullformat-kamera",
    isPhotographic: true,
    positiveTokens: [
      "ultra-photorealistic raw photograph",
      "authentic optical physics",
      "micro-surface texture",
      "natural dynamic range",
      "subtle film grain",
      "shot on Hasselblad X2D 100C"
    ],
    negativeTokens: [
      "cgi",
      "3d render",
      "plastic skin",
      "oversaturated",
      "airbrushed",
      "artificial HDR halo",
      "cartoon",
      "painting",
      "watermark"
    ],
    defaultLens: "50mm-leica",
    defaultLighting: "golden-hour",
    recommendedLut: "portra-400",
    accentColor: "#6366F1"
  },
  portrait: {
    id: "portrait",
    label: "Portrett & Mote",
    shortLabel: "Portrett",
    tagline: "Ekte hudtekstur, blikkfang og optisk bokeh",
    isPhotographic: true,
    positiveTokens: [
      "editorial portrait photography",
      "authentic natural skin pores and fine vellus hair",
      "expressive eyes with natural catchlights",
      "shot on Leica SL2-S",
      "creamy optical bokeh",
      "Kodak Portra 400 color science"
    ],
    negativeTokens: [
      "wax figure",
      "plastic smooth skin",
      "asymmetrical eyes",
      "deformed hands",
      "extra fingers",
      "uncanny valley",
      "heavy makeup filter"
    ],
    defaultLens: "85mm-f1.4",
    defaultLighting: "nordic-overcast",
    recommendedLut: "portra-400",
    accentColor: "#EC4899"
  },
  landscape: {
    id: "landscape",
    label: "Natur & Landskap",
    shortLabel: "Landskap",
    tagline: "Nordisk lys, atmosf\xE6risk dybde og v\xE6r",
    isPhotographic: true,
    positiveTokens: [
      "award-winning National Geographic landscape photograph",
      "atmospheric perspective",
      "volumetric mist and weather realism",
      "crisp foreground-to-infinity sharpness",
      "medium format Phase One IQ4 150MP"
    ],
    negativeTokens: [
      "oversharpened",
      "fake neon sky",
      "flat lighting",
      "blurry horizon",
      "digital painting"
    ],
    defaultLens: "24mm-wide",
    defaultLighting: "blue-hour",
    recommendedLut: "nordic-mist",
    accentColor: "#10B981"
  },
  product: {
    id: "product",
    label: "Produkt & Reklame",
    shortLabel: "Produkt",
    tagline: "Studiofoto for nettbutikk, mat og kampanje",
    isPhotographic: true,
    positiveTokens: [
      "high-end commercial studio product photography",
      "precision specular highlights",
      "tactile material reflections",
      "clean editorial composition",
      "luxury campaign aesthetic"
    ],
    negativeTokens: [
      "cluttered background",
      "messy shadows",
      "amateur flash",
      "distorted packaging",
      "low resolution"
    ],
    defaultLens: "100mm-macro",
    defaultLighting: "studio-softbox",
    recommendedLut: "crisp-commercial",
    accentColor: "#F59E0B"
  },
  architecture: {
    id: "architecture",
    label: "Arkitektur & Interi\xF8r",
    shortLabel: "Arkitektur",
    tagline: "Skandinavisk romf\xF8lelse og rette linjer",
    isPhotographic: true,
    positiveTokens: [
      "Architectural Digest editorial photography",
      "corrected vertical lines with tilt-shift optics",
      "tactile timber concrete and glass materials",
      "balanced interior warm glow and exterior ambient light"
    ],
    negativeTokens: [
      "warped perspective",
      "crooked walls",
      "fisheye distortion",
      "cluttered furniture"
    ],
    defaultLens: "24mm-wide",
    defaultLighting: "blue-hour",
    recommendedLut: "nordic-mist",
    accentColor: "#06B6D4"
  },
  illustration: {
    id: "illustration",
    label: "Kunst & Illustrasjon",
    shortLabel: "Kunst/Maleri",
    tagline: "Akvarell, oljemaleri og redaksjonell kunst",
    isPhotographic: false,
    positiveTokens: [
      "museum-grade fine art illustration",
      "tactile cold-press cotton paper and expressive brushwork",
      "rich pigment granulation",
      "masterful color harmony and focal composition"
    ],
    negativeTokens: [
      "photographic snapshot",
      "cheap clip-art",
      "muddy colors",
      "pixelated edges",
      "watermark"
    ],
    defaultLens: "auto",
    defaultLighting: "golden-hour",
    recommendedLut: "warm-atelier",
    accentColor: "#A855F7"
  },
  stylized3d: {
    id: "stylized3d",
    label: "3D, Spill & Pixar",
    shortLabel: "3D & Spill",
    tagline: "Karakterdesign, Octane og animasjonsfilm",
    isPhotographic: false,
    positiveTokens: [
      "feature-film quality 3D stylized render",
      "Pixar and Unreal Engine 5 path-traced global illumination",
      "subsurface scattering on organic materials",
      "tactile miniature craftsmanship",
      "cinematic volumetric depth"
    ],
    negativeTokens: ["low-poly", "flat mobile game textures", "jagged aliasing", "unlit shaders"],
    defaultLens: "50mm-leica",
    defaultLighting: "golden-hour",
    recommendedLut: "vivid-cinema",
    accentColor: "#3B82F6"
  },
  anime: {
    id: "anime",
    label: "Anime & Konsept",
    shortLabel: "Anime",
    tagline: "Kino-anime, manga og sci-fi konseptkunst",
    isPhotographic: false,
    positiveTokens: [
      "masterpiece theatrical anime key visual",
      "Makoto Shinkai and Studio Ghibli inspired atmospheric background art",
      "crisp expressive linework",
      "luminous painterly sky and dramatic light rays"
    ],
    negativeTokens: ["western 3d CGI", "blurry lineart", "anatomical distortion", "generic sketch"],
    defaultLens: "35mm-f2",
    defaultLighting: "cinema-noir",
    recommendedLut: "vivid-cinema",
    accentColor: "#F43F5E"
  },
  design_logo: {
    id: "design_logo",
    label: "Logo, Plakat & Tekst",
    shortLabel: "Logo & Tekst",
    tagline: "Grafisk design, emblemer og skarp typografi",
    isPhotographic: false,
    positiveTokens: [
      "award-winning Scandinavian graphic design",
      "Swiss modernist grid precision",
      "razor-sharp vector geometry and clean kerning",
      "high-contrast balanced negative space"
    ],
    negativeTokens: [
      "garbled gibberish text",
      "misspelled letters",
      "messy gradients",
      "busy background clutter",
      "blurry edges"
    ],
    defaultLens: "auto",
    defaultLighting: "studio-softbox",
    recommendedLut: "crisp-commercial",
    accentColor: "#EAB308"
  }
};
var LENSES = {
  auto: {
    id: "auto",
    label: "AI-Regiss\xF8r Auto",
    focalBadge: "AUTO",
    description: "Agenten velger optimal optikk for motivet",
    promptFragment: "optimal focal length and balanced composition"
  },
  "85mm-f1.4": {
    id: "85mm-f1.4",
    label: "Portrett & Bokeh",
    focalBadge: "85mm f/1.4",
    description: "Myk uskarp bakgrunn og flatterende ansiktsproporsjoner",
    promptFragment: "shot on 85mm prime lens at f/1.4, shallow depth of field, creamy background separation"
  },
  "35mm-f2": {
    id: "35mm-f2",
    label: "Kino & Gatefoto",
    focalBadge: "35mm f/2.0",
    description: "Naturlig fortellende perspektiv med milj\xF8 rundt motivet",
    promptFragment: "shot on 35mm Summicron f/2.0 lens, cinematic environmental framing"
  },
  "24mm-wide": {
    id: "24mm-wide",
    label: "Vidvinkel & Natur",
    focalBadge: "24mm f/2.8",
    description: "Storsl\xE5tt dybde for landskap, fjorder og arkitektur",
    promptFragment: "shot on 24mm wide-angle f/2.8 lens, expansive depth and crisp edge-to-edge clarity"
  },
  "100mm-macro": {
    id: "100mm-macro",
    label: "Makro & Produkt",
    focalBadge: "100mm Macro",
    description: "Ekstrem detaljskarphet i vanndr\xE5per, stoff, mat og glass",
    promptFragment: "shot on 100mm f/2.8 macro lens, microscopic material detail and crisp specular highlights"
  },
  "50mm-leica": {
    id: "50mm-leica",
    label: "Klassisk Menneske\xF8ye",
    focalBadge: "50mm f/1.4",
    description: "Autentisk, tidl\xF8s perspektivgjengivelse uten forvrengning",
    promptFragment: "shot on 50mm Leica Summilux f/1.4 lens, natural human-eye perspective"
  }
};
var LIGHTING_PRESETS = {
  auto: {
    id: "auto",
    label: "Naturlig tilpasset",
    description: "Tilpasser lyset etter motiv og stemning",
    promptFragment: "physically accurate natural lighting"
  },
  "golden-hour": {
    id: "golden-hour",
    label: "Gyllen time",
    description: "Lav, varm kveldssol med lange myke skygger",
    promptFragment: "warm golden hour sunlight at low angle, soft directional rim light, atmospheric warmth"
  },
  "nordic-overcast": {
    id: "nordic-overcast",
    label: "Nordisk dagslys",
    description: "Diffust, kj\xF8lig og ekstremt flatterende vindus-/skylys",
    promptFragment: "soft diffused Scandinavian overcast daylight, gentle tonal roll-off, authentic natural shadows"
  },
  "studio-softbox": {
    id: "studio-softbox",
    label: "Proff Studiolys",
    description: "Tre-punkts Profoto softboks med presis kantbelysning",
    promptFragment: "three-point Profoto studio softbox lighting, crisp rim light separation, controlled reflections"
  },
  "cinema-noir": {
    id: "cinema-noir",
    label: "Dramatisk Kinolys",
    description: "Dyp chiaroscuro-kontrast og stemningsfulle lyskjegler",
    promptFragment: "dramatic Roger Deakins inspired cinematic lighting, volumetric light beams, deep rich shadows"
  },
  "blue-hour": {
    id: "blue-hour",
    label: "Bl\xE5time & Gl\xF8d",
    description: "Dyp arktisk skumring kombinert med varme lyskilder",
    promptFragment: "arctic twilight blue hour ambiance contrasted with warm tungsten accent glow"
  }
};
var ASPECT_RATIOS = {
  "1:1": {
    id: "1:1",
    label: "1:1",
    useCase: "Kvadrat \xB7 Instagram",
    width: 1024,
    height: 1024,
    ratioCss: "1 / 1"
  },
  "16:9": {
    id: "16:9",
    label: "16:9",
    useCase: "Bredformat \xB7 PC / Kino",
    width: 1344,
    height: 768,
    ratioCss: "16 / 9"
  },
  "9:16": {
    id: "9:16",
    label: "9:16",
    useCase: "Vertikal \xB7 Mobil / Story",
    width: 768,
    height: 1344,
    ratioCss: "9 / 16"
  },
  "4:5": {
    id: "4:5",
    label: "4:5",
    useCase: "Portrett \xB7 Redaksjonell",
    width: 896,
    height: 1120,
    ratioCss: "4 / 5"
  },
  "3:2": {
    id: "3:2",
    label: "3:2",
    useCase: "Klassisk Fullformat",
    width: 1216,
    height: 832,
    ratioCss: "3 / 2"
  },
  "21:9": {
    id: "21:9",
    label: "21:9",
    useCase: "Ultrabred Kino",
    width: 1536,
    height: 640,
    ratioCss: "21 / 9"
  }
};
var QUALITY_TIERS = {
  free: {
    id: "free",
    label: "Gratis Studio",
    badge: "0 kr",
    costNok: 0,
    costOre: 0,
    speedEstimate: "~3\u20135 sek",
    modelId: "flux-free-cloud",
    modelLabel: "FLUX Cloud (Gratis)",
    description: "Fungerer umiddelbart uten API-n\xF8kkel eller kort. Perfekt for fri utforskning.",
    upscaleIncluded: false
  },
  draft: {
    id: "draft",
    label: "Hurtigutkast",
    badge: "4 \xF8re",
    costNok: 0.04,
    costOre: 4,
    speedEstimate: "~1.1 sek",
    modelId: "fal-ai/flux/schnell",
    modelLabel: "FLUX.1 [schnell]",
    description: "Lynrask testing av komposisjon og id\xE9er \u2013 lag 25 utkast for kun 1 krone.",
    upscaleIncluded: false
  },
  studio_hd: {
    id: "studio_hd",
    label: "Studio HD",
    badge: "38 \xF8re",
    costNok: 0.38,
    costOre: 38,
    speedEstimate: "~3.8 sek",
    modelId: "fal-ai/flux-pro/v1.1",
    modelLabel: "FLUX 1.1 [pro] HD",
    description: "Flaggskip-fotorealisme, presis tekstgjengivelse, ekte hudtekstur og dybde.",
    upscaleIncluded: false
  },
  master_4k: {
    id: "master_4k",
    label: "Master 4K",
    badge: "42 \xF8re",
    costNok: 0.42,
    costOre: 42,
    speedEstimate: "~5.2 sek",
    modelId: "fal-ai/flux-pro/v1.1-ultra",
    modelLabel: "FLUX 1.1 [pro] + 4K Upscale",
    description: "Toppmodellen kombinert med h\xF8yoppl\xF8selig detaljoppskalering klar for trykk.",
    upscaleIncluded: true
  }
};

// server/validation.ts
var MAX_PROMPT_CHARS = 4e3;
var MAX_PIXELS = 4096 * 2048;
var MAX_IMAGE_DATAURL_CHARS = 12e6;
var MAX_PIN_CHARS = 200;
var MAX_KEY_CHARS = 500;
var MAX_SEED = Number.MAX_SAFE_INTEGER;
var QUALITY_TIER_IDS = Object.keys(QUALITY_TIERS);
var GENRE_IDS = Object.keys(GENRES);
var ASPECT_RATIO_IDS = Object.keys(ASPECT_RATIOS);
var LENS_IDS = Object.keys(LENSES);
var LIGHTING_IDS = Object.keys(LIGHTING_PRESETS);
var VIDEO_ENGINES = ["cinema_free", "ltx_free", "ltx_fal", "kling_fal"];
var ALLOWED_MODEL_IDS = [
  .../* @__PURE__ */ new Set([
    ...Object.values(QUALITY_TIERS).map((t) => t.modelId),
    "fal-ai/flux/schnell",
    "fal-ai/flux-pro/v1.1",
    "fal-ai/flux-pro/v1.1-ultra",
    "fal-ai/flux-pro/kontext",
    "fal-ai/recraft-v3",
    "fal-ai/ideogram/v3",
    "black-forest-labs/FLUX.1-Kontext-Dev",
    "gpt-image-1",
    "imagen-3.0-generate-002"
  ])
];
var IMAGE_DATA_URL_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=\s]+$/;
function isPlainObject(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
var absent = (v) => v === void 0 || v === null || v === "";
function checkString(v, field, max) {
  if (absent(v)) return null;
  if (typeof v !== "string") return `Ugyldig verdi for \xAB${field}\xBB: m\xE5 v\xE6re tekst.`;
  if (v.length > max) return `\xAB${field}\xBB er for lang (maks ${max} tegn).`;
  return null;
}
function checkEnum(v, field, allowed) {
  if (absent(v)) return null;
  if (typeof v !== "string" || !allowed.includes(v)) return `Ugyldig verdi for \xAB${field}\xBB.`;
  return null;
}
function checkImageDataUrl(v, field, required) {
  if (absent(v)) return required ? `\xAB${field}\xBB mangler.` : null;
  if (typeof v !== "string") return `\xAB${field}\xBB m\xE5 v\xE6re en bilde-dataURL.`;
  if (v.length > MAX_IMAGE_DATAURL_CHARS) return `\xAB${field}\xBB er for stort (maks ca. 12 MB).`;
  if (!IMAGE_DATA_URL_RE.test(v)) {
    return `\xAB${field}\xBB m\xE5 v\xE6re en data:image/(png|jpeg|webp);base64-URL. Eksterne URL-er er ikke tillatt.`;
  }
  return null;
}
function firstError(...results) {
  for (const r of results) if (r) return r;
  return null;
}
function checkPin(body) {
  return checkString(body.accessPin, "accessPin", MAX_PIN_CHARS);
}
function checkKeyFields(body, names) {
  for (const n of names) {
    const err = checkString(body[n], n, MAX_KEY_CHARS);
    if (err) return err;
  }
  return null;
}
function checkBodyObject(body) {
  return isPlainObject(body) ? null : "Ugyldig foresp\xF8rsel: JSON-objekt forventet.";
}
function validateVideoBody(body) {
  const objErr = checkBodyObject(body);
  if (objErr) return objErr;
  const b = body;
  return firstError(
    checkImageDataUrl(b.imageDataUrl, "imageDataUrl", true),
    checkString(b.motionPrompt, "motionPrompt", MAX_PROMPT_CHARS),
    checkEnum(b.engine, "engine", VIDEO_ENGINES),
    checkKeyFields(b, ["falKey", "hfToken"]),
    checkPin(b)
  );
}

// server/vercel/video.ts
async function handler(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, errorMessage: "Kun POST st\xF8ttes" });
    return;
  }
  if (await rejectIfRateLimited(req, res)) return;
  if (rejectIfInvalid(req, res, validateVideoBody)) return;
  try {
    const body = await readJsonBody(req);
    const out = await executeImageToVideo({
      imageDataUrl: String(body.imageDataUrl || ""),
      motionPrompt: String(body.motionPrompt || ""),
      engine: body.engine || "cinema_free",
      falKey: body.falKey,
      hfToken: body.hfToken,
      accessPin: body.accessPin
    });
    sendJson(res, 200, out);
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      allowBrowserFallback: true,
      translatedMotionPrompt: "subtle cinematic camera movement",
      errorMessage: error instanceof Error ? error.message : "Feil under videogenerering"
    });
  }
}
export {
  handler as default
};
