// Auto-bundled ESM Serverless Function for Vercel (zero relative .ts imports)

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
    negativeTokens: [
      "low-poly",
      "flat mobile game textures",
      "jagged aliasing",
      "unlit shaders"
    ],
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
    negativeTokens: [
      "western 3d CGI",
      "blurry lineart",
      "anatomical distortion",
      "generic sketch"
    ],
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
  const [value, pttl] = await upstashPipeline([["GET", key], ["PTTL", key]]);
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

// server/providers/shared.ts
function detectImageMimeFromBuffer(buf, headerContentType) {
  if (buf.byteLength < 1024) return null;
  if (buf[0] === 255 && buf[1] === 216 && buf[2] === 255) {
    return "image/jpeg";
  }
  if (buf[0] === 137 && buf[1] === 80 && buf[2] === 78 && buf[3] === 71) {
    return "image/png";
  }
  if (buf[0] === 82 && buf[1] === 73 && buf[2] === 70 && buf[3] === 70 && buf[8] === 87 && buf[9] === 69 && buf[10] === 66 && buf[11] === 80) {
    return "image/webp";
  }
  const headStr = buf.subarray(0, 32).toString("utf8").trimStart();
  if (headStr.startsWith("<") || headStr.startsWith("{") || headStr.startsWith("[")) {
    return null;
  }
  if (headerContentType && headerContentType.toLowerCase().startsWith("image/")) {
    return headerContentType.split(";")[0].trim();
  }
  return null;
}
async function fetchWithTimeout(url, init = {}, timeoutMs = 3e4) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) ImageCreatorStudio/1.2",
        ...init.headers || {}
      }
    });
  } finally {
    clearTimeout(timer);
  }
}
async function fetchImageAsDataUrl(url, headers = {}, timeoutMs = 32e3) {
  const res = await fetchWithTimeout(
    url,
    {
      method: "GET",
      headers: {
        Accept: "image/webp,image/png,image/jpeg,image/*;q=0.9,*/*;q=0.5",
        ...headers
      }
    },
    timeoutMs
  );
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fra bilde-URL`);
  }
  const arr = await res.arrayBuffer();
  const buf = Buffer.from(arr);
  const mime = detectImageMimeFromBuffer(buf, res.headers.get("content-type"));
  if (!mime) {
    throw new Error("Mottok ikke gyldige bildedata (HTML/tekst avvist)");
  }
  return `data:${mime};base64,${buf.toString("base64")}`;
}
function clampDim32(v) {
  const clamped = Math.max(512, Math.min(1536, v));
  return Math.round(clamped / 32) * 32;
}

// server/providers/fal.ts
async function generateViaFalServer(input, falKey) {
  if (input.referenceImageDataUrl) {
    const kontextRes = await fetchWithTimeout(
      "https://fal.run/fal-ai/flux-pro/kontext",
      {
        method: "POST",
        headers: {
          Authorization: `Key ${falKey.trim()}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          prompt: input.masterPrompt,
          image_url: input.referenceImageDataUrl,
          seed: input.seed,
          guidance_scale: 3.2,
          safety_tolerance: "4"
        })
      },
      44e3
    );
    if (kontextRes.ok) {
      const kData = await kontextRes.json();
      const kUrl = kData?.images?.[0]?.url || kData?.image?.url;
      if (kUrl) return await fetchImageAsDataUrl(kUrl, {}, 25e3);
    } else {
      const errTxt = await kontextRes.text();
      throw new Error(`FLUX Kontext HTTP ${kontextRes.status}: ${errTxt.slice(0, 120)}`);
    }
  }
  if (input.selectedModelId === "fal-ai/recraft-v3" || input.selectedModelId === "fal-ai/ideogram/v3") {
    const specEndpoint = `https://fal.run/${input.selectedModelId}`;
    const specRes = await fetchWithTimeout(
      specEndpoint,
      {
        method: "POST",
        headers: {
          Authorization: `Key ${falKey.trim()}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          prompt: input.masterPrompt,
          image_size: { width: input.width, height: input.height },
          seed: input.seed
        })
      },
      4e4
    );
    if (specRes.ok) {
      const sData = await specRes.json();
      const sUrl = sData?.images?.[0]?.url || sData?.image?.url;
      if (sUrl) return await fetchImageAsDataUrl(sUrl, {}, 25e3);
    }
  }
  const endpoint = input.qualityTier === "draft" ? "https://fal.run/fal-ai/flux/schnell" : input.qualityTier === "master_4k" || input.selectedModelId === "fal-ai/flux-pro/v1.1-ultra" ? "https://fal.run/fal-ai/flux-pro/v1.1-ultra" : "https://fal.run/fal-ai/flux-pro/v1.1";
  const res = await fetchWithTimeout(
    endpoint,
    {
      method: "POST",
      headers: {
        Authorization: `Key ${falKey.trim()}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        prompt: input.masterPrompt,
        image_size: { width: input.width, height: input.height },
        seed: input.seed,
        num_images: 1,
        safety_tolerance: "4"
      })
    },
    45e3
  );
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`fal.ai HTTP ${res.status}: ${txt.slice(0, 120)}`);
  }
  const data = await res.json();
  const url = data?.images?.[0]?.url || data?.image?.url;
  if (!url) throw new Error("Ingen URL fra fal.ai");
  return await fetchImageAsDataUrl(url, {}, 25e3);
}

// server/providers/gemini.ts
async function generateViaGeminiServer(input, geminiKey) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(
    geminiKey.trim()
  )}`;
  const res = await fetchWithTimeout(
    endpoint,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        instances: [{ prompt: input.masterPrompt }],
        parameters: { sampleCount: 1 }
      })
    },
    4e4
  );
  if (!res.ok) {
    throw new Error(`Gemini Imagen HTTP ${res.status}`);
  }
  const data = await res.json();
  const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
  if (!b64) throw new Error("Tomt svar fra Gemini Imagen");
  return `data:image/png;base64,${b64}`;
}

// server/providers/gradio.ts
async function generateViaGradioFluxSpace(spaceId, input, hfToken, maxWaitMs = 34e3) {
  const { Client } = await import("@gradio/client");
  const validToken = hfToken && hfToken.trim().startsWith("hf_") ? hfToken.trim() : void 0;
  const connectTimeout = Math.min(12e3, Math.max(5e3, Math.floor(maxWaitMs * 0.4)));
  const client = await Promise.race([
    Client.connect(spaceId, validToken ? { token: validToken } : void 0),
    new Promise(
      (_, reject) => setTimeout(
        () => reject(new Error(`Tidsavbrudd ved tilkobling til ${spaceId}`)),
        connectTimeout
      )
    )
  ]);
  try {
    const safeSeed = Math.abs(Math.floor(input.seed)) % 2147483647;
    const width = clampDim32(input.width);
    const height = clampDim32(input.height);
    const payload = spaceId === "multimodalart/FLUX.1-merged" ? {
      prompt: input.masterPrompt.slice(0, 900),
      seed: safeSeed,
      randomize_seed: false,
      width,
      height,
      guidance_scale: 3.5,
      num_inference_steps: 8
    } : {
      prompt: input.masterPrompt.slice(0, 900),
      seed: safeSeed,
      randomize_seed: false,
      width,
      height,
      num_inference_steps: 4
    };
    const predictTimeout = Math.max(8e3, maxWaitMs - connectTimeout);
    const result = await Promise.race([
      client.predict("/infer", payload),
      new Promise(
        (_, reject) => setTimeout(
          () => reject(new Error(`Tidsavbrudd under GPU-generering p\xE5 ${spaceId}`)),
          predictTimeout
        )
      )
    ]);
    const dataArr = result.data;
    const first = dataArr?.[0];
    if (!first) {
      throw new Error("Tomt svar fra Gradio FLUX Space");
    }
    if (typeof first === "string" && first.startsWith("data:image/")) {
      return first;
    }
    const fileObj = first;
    if (fileObj.data && fileObj.data.startsWith("data:image/")) {
      return fileObj.data;
    }
    let fileUrl = fileObj.url || "";
    if (!fileUrl && fileObj.path && client.config?.root) {
      const root = client.config.root.replace(/\/$/, "");
      fileUrl = `${root}/gradio_api/file=${fileObj.path}`;
    }
    if (!fileUrl) {
      throw new Error("Fant ingen bilde-URL i svaret fra Gradio Space");
    }
    const authHeaders = validToken ? { Authorization: `Bearer ${validToken}` } : {};
    return await fetchImageAsDataUrl(fileUrl, authHeaders, 2e4);
  } finally {
    try {
      client.close();
    } catch {
    }
  }
}
function dataUrlToImageBlob(dataUrl) {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) {
    throw new Error("Ugyldig bilde-dataURL");
  }
  const header = dataUrl.slice(0, commaIdx);
  const b64 = dataUrl.slice(commaIdx + 1);
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
  const buf = Buffer.from(b64, "base64");
  return new Blob([buf], { type: mime });
}
async function generateViaGradioQwenFastEdit(input, hfToken, maxWaitMs = 24e3) {
  if (!input.referenceImageDataUrl) {
    throw new Error("Mangler opplastet bilde");
  }
  const { Client } = await import("@gradio/client");
  const validToken = hfToken && hfToken.trim().startsWith("hf_") ? hfToken.trim() : void 0;
  const connectTimeout = Math.min(9e3, Math.max(4e3, Math.floor(maxWaitMs * 0.35)));
  const client = await Promise.race([
    Client.connect(
      "multimodalart/Qwen-Image-Edit-Fast",
      validToken ? { token: validToken } : void 0
    ),
    new Promise(
      (_, reject) => setTimeout(
        () => reject(new Error("Tidsavbrudd ved tilkobling til Qwen-Image-Edit-Fast")),
        connectTimeout
      )
    )
  ]);
  try {
    const safeSeed = Math.abs(Math.floor(input.seed)) % 2147483647;
    const imageBlob = dataUrlToImageBlob(input.referenceImageDataUrl);
    const predictTimeout = Math.max(9e3, maxWaitMs - connectTimeout);
    const promptText = input.masterPrompt.slice(0, 750);
    let endpointName = "/infer";
    const payload = {
      image: imageBlob,
      prompt: promptText,
      seed: safeSeed,
      randomize_seed: false,
      true_guidance_scale: 1,
      num_inference_steps: 8,
      rewrite_prompt: false
    };
    try {
      const apiInfo = await client.view_api();
      const endpoints = apiInfo?.named_endpoints || {};
      if (!endpoints["/infer"]) {
        const found = Object.keys(endpoints).find(
          (k) => /infer|edit|predict|generate/i.test(k)
        );
        if (found) endpointName = found;
      }
      const params = endpoints[endpointName]?.parameters || [];
      if (params.length > 0) {
        for (const k of Object.keys(payload)) delete payload[k];
        for (const p of params) {
          const name = p.parameter_name || "";
          const comp = (p.component || "").toLowerCase();
          if (name === "images" || comp.includes("gallery")) {
            payload[name] = [{ image: imageBlob }];
          } else if (name === "image" || name === "input_image" || comp === "image") {
            payload[name] = imageBlob;
          } else if (name === "prompt") {
            payload[name] = promptText;
          } else if (name === "seed") {
            payload[name] = safeSeed;
          } else if (name === "randomize_seed") {
            payload[name] = false;
          } else if (name === "rewrite_prompt") {
            payload[name] = false;
          } else if (name === "num_inference_steps" || name === "steps") {
            payload[name] = 8;
          } else if (name === "true_guidance_scale" || name === "guidance_scale") {
            payload[name] = 1;
          } else if (name === "num_images_per_prompt") {
            payload[name] = 1;
          }
        }
      }
    } catch {
    }
    const result = await Promise.race([
      client.predict(endpointName, payload),
      new Promise(
        (_, reject) => setTimeout(
          () => reject(new Error("Tidsavbrudd under Qwen-Image-Edit-Fast")),
          predictTimeout
        )
      )
    ]);
    const dataArr = result.data;
    const first = Array.isArray(dataArr?.[0]) ? dataArr[0][0] : dataArr?.[0];
    if (!first) throw new Error("Tomt svar fra Qwen-Image-Edit-Fast");
    if (typeof first === "string" && first.startsWith("data:image/")) {
      return first;
    }
    const fileObj = first;
    if (fileObj.data && fileObj.data.startsWith("data:image/")) {
      return fileObj.data;
    }
    let fileUrl = fileObj.url || "";
    if (!fileUrl && fileObj.path && client.config?.root) {
      const root = client.config.root.replace(/\/$/, "");
      fileUrl = `${root}/gradio_api/file=${fileObj.path}`;
    }
    if (!fileUrl) throw new Error("Fant ingen bilde-URL fra Qwen-Image-Edit-Fast");
    const authHeaders = validToken ? { Authorization: `Bearer ${validToken}` } : {};
    return await fetchImageAsDataUrl(fileUrl, authHeaders, 18e3);
  } finally {
    try {
      client.close();
    } catch {
    }
  }
}
async function generateViaGradioKontextEdit(input, hfToken, maxWaitMs = 36e3) {
  if (!input.referenceImageDataUrl) {
    throw new Error("Mangler opplastet bilde for FLUX Kontext");
  }
  const { Client } = await import("@gradio/client");
  const validToken = hfToken && hfToken.trim().startsWith("hf_") ? hfToken.trim() : void 0;
  const connectTimeout = Math.min(12e3, Math.max(5e3, Math.floor(maxWaitMs * 0.35)));
  const client = await Promise.race([
    Client.connect(
      "black-forest-labs/FLUX.1-Kontext-Dev",
      validToken ? { token: validToken } : void 0
    ),
    new Promise(
      (_, reject) => setTimeout(
        () => reject(new Error("Tidsavbrudd ved tilkobling til FLUX.1-Kontext-Dev")),
        connectTimeout
      )
    )
  ]);
  try {
    const safeSeed = Math.abs(Math.floor(input.seed)) % 2147483647;
    const imageBlob = dataUrlToImageBlob(input.referenceImageDataUrl);
    const predictTimeout = Math.max(12e3, maxWaitMs - connectTimeout);
    const result = await Promise.race([
      client.predict("/infer", {
        input_image: imageBlob,
        prompt: input.masterPrompt.slice(0, 750),
        seed: safeSeed,
        randomize_seed: false,
        guidance_scale: 2.5,
        steps: 24
      }),
      new Promise(
        (_, reject) => setTimeout(
          () => reject(new Error("Tidsavbrudd under FLUX Kontext bilderedigering")),
          predictTimeout
        )
      )
    ]);
    const dataArr = result.data;
    const first = dataArr?.[0];
    if (!first) {
      throw new Error("Tomt svar fra FLUX.1-Kontext-Dev");
    }
    if (typeof first === "string" && first.startsWith("data:image/")) {
      return first;
    }
    const fileObj = first;
    if (fileObj.data && fileObj.data.startsWith("data:image/")) {
      return fileObj.data;
    }
    let fileUrl = fileObj.url || "";
    if (!fileUrl && fileObj.path && client.config?.root) {
      const root = client.config.root.replace(/\/$/, "");
      fileUrl = `${root}/gradio_api/file=${fileObj.path}`;
    }
    if (!fileUrl) {
      throw new Error("Fant ingen bilde-URL fra FLUX Kontext");
    }
    const authHeaders = validToken ? { Authorization: `Bearer ${validToken}` } : {};
    return await fetchImageAsDataUrl(fileUrl, authHeaders, 2e4);
  } finally {
    try {
      client.close();
    } catch {
    }
  }
}

// server/providers/horde.ts
async function pickBestOnlineHordeModel() {
  try {
    const res = await fetchWithTimeout(
      "https://aihorde.net/api/v2/status/models?type=image&min_count=1",
      { method: "GET" },
      5e3
    );
    if (res.ok) {
      const models = await res.json();
      const byName = new Map(models.map((m) => [m.name, m]));
      for (const fluxCandidate of [
        "Flux.1-Schnell fp8 (Compact)",
        "Flux.1-Schnell"
      ]) {
        const hit = byName.get(fluxCandidate);
        if (hit && hit.count >= 1) {
          return { modelName: hit.name, isFlux: true };
        }
      }
      for (const xlCandidate of [
        "AlbedoBase XL (SDXL)",
        "Juggernaut XL",
        "Dreamshaper XL",
        "ICBINP XL",
        "Animagine XL"
      ]) {
        const hit = byName.get(xlCandidate);
        if (hit && hit.count >= 1) {
          return { modelName: hit.name, isFlux: false };
        }
      }
    }
  } catch {
  }
  return { modelName: "Flux.1-Schnell fp8 (Compact)", isFlux: true };
}
async function generateViaAiHorde(input, maxWaitMs = 52e3) {
  const chosen = await pickBestOnlineHordeModel();
  const maxSide = chosen.isFlux ? 896 : 640;
  const scale = maxSide / Math.max(input.width, input.height);
  const hordeW = Math.max(384, Math.round(input.width * scale / 64) * 64);
  const hordeH = Math.max(384, Math.round(input.height * scale / 64) * 64);
  const combinedPrompt = chosen.isFlux ? input.masterPrompt.slice(0, 650) : `${input.masterPrompt.slice(0, 550)} ### ${input.negativePrompt.slice(0, 240)}`;
  const headers = {
    apikey: process.env.HORDE_API_KEY?.trim() || "0000000000",
    "Client-Agent": "ImageCreatorStudio:1.3:github.com/robertkolakowski-ai/imagecreator",
    "Content-Type": "application/json"
  };
  const submitRes = await fetchWithTimeout(
    "https://aihorde.net/api/v2/generate/async",
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        prompt: combinedPrompt,
        models: [chosen.modelName],
        params: {
          width: hordeW,
          height: hordeH,
          steps: chosen.isFlux ? 4 : 20,
          cfg_scale: chosen.isFlux ? 1 : 6.5,
          sampler_name: chosen.isFlux ? "k_euler" : "k_dpmpp_2m",
          seed: String(input.seed),
          n: 1
        },
        nsfw: false,
        censor_nsfw: true,
        r2: true
      })
    },
    15e3
  );
  if (!submitRes.ok) {
    const txt = await submitRes.text();
    throw new Error(`AI Horde (${chosen.modelName}) HTTP ${submitRes.status}: ${txt.slice(0, 90)}`);
  }
  const submitJson = await submitRes.json();
  const jobId = submitJson.id;
  if (!jobId) {
    throw new Error("AI Horde returnerte ingen jobb-ID");
  }
  const deadline = Date.now() + Math.max(12e3, maxWaitMs);
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 2400));
    const checkRes = await fetchWithTimeout(
      `https://aihorde.net/api/v2/generate/check/${jobId}`,
      { headers },
      1e4
    );
    if (!checkRes.ok) continue;
    const checkData = await checkRes.json();
    if (checkData.faulted || checkData.is_possible === false) {
      throw new Error("AI Horde kunne ikke fullf\xF8re genereringen");
    }
    if (checkData.done) {
      const statusRes = await fetchWithTimeout(
        `https://aihorde.net/api/v2/generate/status/${jobId}`,
        { headers },
        15e3
      );
      if (!statusRes.ok) {
        throw new Error(`AI Horde status HTTP ${statusRes.status}`);
      }
      const statusData = await statusRes.json();
      const imgField = statusData.generations?.[0]?.img;
      if (!imgField) {
        throw new Error("AI Horde returnerte tomt bilde");
      }
      if (imgField.startsWith("http")) {
        return await fetchImageAsDataUrl(imgField, {}, 2e4);
      }
      return `data:image/webp;base64,${imgField}`;
    }
  }
  throw new Error("AI Horde tidsavbrudd (k\xF8 for lang)");
}

// server/providers/huggingface.ts
async function generateViaHuggingFaceRouter(input, hfToken) {
  const res = await fetchWithTimeout(
    "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${hfToken.trim()}`,
        "Content-Type": "application/json",
        Accept: "image/jpeg,image/png,image/webp"
      },
      body: JSON.stringify({
        inputs: input.masterPrompt.slice(0, 900),
        parameters: {
          width: clampDim32(input.width),
          height: clampDim32(input.height),
          num_inference_steps: 4,
          seed: input.seed
        }
      })
    },
    3e4
  );
  if (!res.ok) {
    throw new Error(`HF Router svarte HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const mime = detectImageMimeFromBuffer(buf, res.headers.get("content-type"));
  if (!mime) {
    throw new Error("HF Router returnerte ikke bilde");
  }
  return `data:${mime};base64,${buf.toString("base64")}`;
}

// server/providers/openai.ts
async function generateViaOpenAIServer(input, openaiKey) {
  const size = input.width > input.height ? "1792x1024" : input.height > input.width ? "1024x1792" : "1024x1024";
  const res = await fetchWithTimeout(
    "https://api.openai.com/v1/images/generations",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiKey.trim()}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "dall-e-3",
        prompt: input.masterPrompt.slice(0, 3800),
        n: 1,
        size,
        quality: "hd",
        response_format: "b64_json"
      })
    },
    45e3
  );
  if (!res.ok) {
    throw new Error(`OpenAI HTTP ${res.status}`);
  }
  const data = await res.json();
  const b64 = data?.data?.[0]?.b64_json;
  if (b64) return `data:image/png;base64,${b64}`;
  const url = data?.data?.[0]?.url;
  if (url) return await fetchImageAsDataUrl(url, {}, 2e4);
  throw new Error("Tomt svar fra OpenAI");
}

// server/providers/pollinations.ts
async function generateViaPollinationsServer(input) {
  const shortPrompt = input.masterPrompt.slice(0, 340).trim();
  const w = clampDim32(input.width);
  const h = clampDim32(input.height);
  try {
    const postRes = await fetchWithTimeout(
      "https://gen.pollinations.ai/v1/images/generations",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "flux",
          prompt: shortPrompt,
          size: `${w}x${h}`,
          seed: input.seed,
          response_format: "b64_json"
        })
      },
      26e3
    );
    if (postRes.ok) {
      const json = await postRes.json();
      const b64 = json?.data?.[0]?.b64_json;
      if (b64 && b64.length > 500) {
        return `data:image/jpeg;base64,${b64}`;
      }
      const u = json?.data?.[0]?.url;
      if (u) {
        return await fetchImageAsDataUrl(u, {}, 2e4);
      }
    }
  } catch {
  }
  try {
    const unifiedUrl = `https://gen.pollinations.ai/image/${encodeURIComponent(
      shortPrompt
    )}?model=flux&width=${w}&height=${h}&seed=${input.seed}`;
    return await fetchImageAsDataUrl(unifiedUrl, {}, 28e3);
  } catch {
  }
  const legacyUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    shortPrompt
  )}?model=flux&width=${w}&height=${h}&seed=${input.seed}`;
  return await fetchImageAsDataUrl(legacyUrl, {}, 32e3);
}

// server/providers/together.ts
async function generateViaTogetherServer(input, togetherKey) {
  const model = input.qualityTier === "draft" || input.qualityTier === "free" ? "black-forest-labs/FLUX.1-schnell" : "black-forest-labs/FLUX.1.1-pro";
  const res = await fetchWithTimeout(
    "https://api.together.xyz/v1/images/generations",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${togetherKey.trim()}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        prompt: input.masterPrompt,
        width: clampDim32(input.width),
        height: clampDim32(input.height),
        seed: input.seed,
        steps: input.qualityTier === "draft" ? 4 : 24,
        n: 1,
        response_format: "b64_json"
      })
    },
    4e4
  );
  if (!res.ok) {
    throw new Error(`Together AI HTTP ${res.status}`);
  }
  const data = await res.json();
  const b64 = data?.data?.[0]?.b64_json;
  if (b64) return `data:image/jpeg;base64,${b64}`;
  const url = data?.data?.[0]?.url;
  if (url) return await fetchImageAsDataUrl(url, {}, 2e4);
  throw new Error("Tomt svar fra Together AI");
}

// server/providers/index.ts
function isNetworkSandboxBlockedError(msg) {
  return /Space metadata could not be loaded|ENOTFOUND|EAI_AGAIN|ECONNREFUSED|EHOSTUNREACH|ENETUNREACH|fetch failed|Failed to fetch/i.test(
    msg
  );
}
async function isServerOutboundSandboxed() {
  try {
    const res = await fetchWithTimeout(
      "https://huggingface.co/api/spaces/black-forest-labs/FLUX.1-schnell",
      { method: "HEAD" },
      2500
    );
    return false;
  } catch (err) {
    const msg = err instanceof Error ? `${err.message} ${err.cause?.code || ""}` : String(err);
    return /ENOTFOUND|EAI_AGAIN|ECONNREFUSED|EHOSTUNREACH|ENETUNREACH|fetch failed/i.test(msg);
  }
}
function computeTierCost(qualityTier) {
  const spec = QUALITY_TIERS[qualityTier] ?? QUALITY_TIERS.free;
  return { nok: spec.costNok, ore: spec.costOre };
}
async function executeServerImageSynthesis(input) {
  const attempts = [];
  const rawKeys = input.apiKeys || {};
  const keys = {
    falKey: rawKeys.falKey?.trim() || resolveServerKey("fal", input.accessPin) || "",
    // HF-token er gratis-kvote (ikke betalt per generering), men serverens env-token
    // låses bak PIN når STUDIO_ACCESS_CODE er aktivert.
    hfToken: rawKeys.hfToken?.trim() || resolveServerKey("hf", input.accessPin) || "",
    togetherKey: rawKeys.togetherKey?.trim() || resolveServerKey("together", input.accessPin) || "",
    openaiKey: rawKeys.openaiKey?.trim() || resolveServerKey("openai", input.accessPin) || "",
    geminiKey: rawKeys.geminiKey?.trim() || resolveServerKey("gemini", input.accessPin) || ""
  };
  const serverKeyUsed = {
    falKey: Boolean(keys.falKey) && !rawKeys.falKey?.trim(),
    togetherKey: Boolean(keys.togetherKey) && !rawKeys.togetherKey?.trim(),
    openaiKey: Boolean(keys.openaiKey) && !rawKeys.openaiKey?.trim(),
    geminiKey: Boolean(keys.geminiKey) && !rawKeys.geminiKey?.trim()
  };
  let budgetBlocked = false;
  if (Object.values(serverKeyUsed).some(Boolean) && await isBudgetExhausted()) {
    for (const name of Object.keys(serverKeyUsed)) {
      if (serverKeyUsed[name]) {
        keys[name] = "";
        serverKeyUsed[name] = false;
        budgetBlocked = true;
      }
    }
  }
  const tierCost = computeTierCost(input.qualityTier);
  const budgetCostNok = Math.max(
    tierCost.nok > 0 ? tierCost.nok : COST_ESTIMATE_NOK.imageFallback,
    input.referenceImageDataUrl ? COST_ESTIMATE_NOK.imageFallback : 0
  );
  const explicitPaidProvider = input.activeProvider === "fal" || input.activeProvider === "together" || input.activeProvider === "openai" || input.activeProvider === "gemini";
  const wantsPaid = input.qualityTier !== "free" || explicitPaidProvider;
  const hasPaidKey = Boolean(
    keys.falKey || keys.togetherKey || keys.openaiKey || keys.geminiKey
  );
  if (await isServerOutboundSandboxed()) {
    return {
      ok: false,
      sandboxRestricted: true,
      allowBrowserFallback: true,
      attempts: [
        {
          provider: "Server Outbound Check",
          ok: false,
          ms: 120,
          error: "Isolert container-nettverk detektert \u2013 bruker direkte nettleser-syntese."
        }
      ],
      errorMessage: "Server er nettverksisolert \u2013 kj\xF8rer direkte fra nettleser."
    };
  }
  const runStep = async (label, paid, fn, usesServerKey = false) => {
    const t0 = Date.now();
    try {
      const imageUrl = await fn();
      attempts.push({ provider: label, ok: true, ms: Date.now() - t0 });
      if (paid && usesServerKey) await addSpendNok(budgetCostNok);
      return {
        ok: true,
        imageUrl,
        providerUsed: label,
        paidUsed: paid,
        actualCostNok: paid ? tierCost.nok : 0,
        actualCostOre: paid ? tierCost.ore : 0,
        attempts
      };
    } catch (err) {
      const rawErr = err instanceof Error ? `${err.message}${err.cause ? ` (${err.cause?.code || err.cause?.message})` : ""}` : String(err);
      attempts.push({
        provider: label,
        ok: false,
        ms: Date.now() - t0,
        error: rawErr
      });
      return null;
    }
  };
  if (keys.falKey?.trim() && (wantsPaid || input.activeProvider === "fal")) {
    const falLabel = input.referenceImageDataUrl ? wantsPaid ? "fal.ai \xB7 FLUX.1 Kontext [Pro] (Bilderedigering)" : "fal.ai \xB7 FLUX.1 Kontext (Bilderedigering)" : input.selectedModelId === "fal-ai/ideogram/v3" ? "fal.ai \xB7 Ideogram V3" : input.selectedModelId === "fal-ai/recraft-v3" ? "fal.ai \xB7 Recraft V3" : input.qualityTier === "draft" ? "fal.ai \xB7 FLUX.1 [schnell]" : input.qualityTier === "master_4k" ? "fal.ai \xB7 FLUX 1.1 [pro] Ultra (4K)" : "fal.ai \xB7 FLUX 1.1 [pro] HD";
    const hit = await runStep(
      falLabel,
      true,
      () => generateViaFalServer(input, keys.falKey),
      serverKeyUsed.falKey
    );
    if (hit) return hit;
  }
  if (input.referenceImageDataUrl) {
    const isVercel2 = Boolean(process.env.VERCEL);
    const hitQwenFast = await runStep(
      "Qwen-Image-Edit Lightning \xB7 Ansikts- & Bilderedigering (Gratis)",
      false,
      () => generateViaGradioQwenFastEdit(
        input,
        keys.hfToken,
        isVercel2 ? 16e3 : 28e3
      )
    );
    if (hitQwenFast) return hitQwenFast;
    if (!isVercel2 || keys.hfToken?.trim()) {
      const hitKontextFree = await runStep(
        "FLUX.1 Kontext [Dev] \xB7 Bilderedigering (Gratis)",
        false,
        () => generateViaGradioKontextEdit(
          input,
          keys.hfToken,
          isVercel2 ? 2e4 : 4e4
        )
      );
      if (hitKontextFree) return hitKontextFree;
    }
    return {
      ok: false,
      allowBrowserFallback: true,
      attempts,
      errorMessage: "Gratis server-redigering er opptatt akkurat n\xE5. Ruter bilderedigering via din nettleser-kvote..."
    };
  }
  if (wantsPaid && keys.togetherKey?.trim()) {
    const hit = await runStep(
      "Together AI \xB7 FLUX",
      true,
      () => generateViaTogetherServer(input, keys.togetherKey),
      serverKeyUsed.togetherKey
    );
    if (hit) return hit;
  }
  if (wantsPaid && keys.openaiKey?.trim()) {
    const hit = await runStep(
      "OpenAI \xB7 DALL\xB7E 3 HD",
      true,
      () => generateViaOpenAIServer(input, keys.openaiKey),
      serverKeyUsed.openaiKey
    );
    if (hit) return hit;
  }
  if (wantsPaid && keys.geminiKey?.trim()) {
    const hit = await runStep(
      "Google Imagen 3",
      true,
      () => generateViaGeminiServer(input, keys.geminiKey),
      serverKeyUsed.geminiKey
    );
    if (hit) return hit;
  }
  if (keys.hfToken?.trim()) {
    const hit = await runStep(
      "Hugging Face \xB7 FLUX.1 [schnell]",
      false,
      () => generateViaHuggingFaceRouter(input, keys.hfToken)
    );
    if (hit) return hit;
  }
  if (wantsPaid && !hasPaidKey) {
    return {
      ok: false,
      allowBrowserFallback: false,
      actualCostNok: 0,
      actualCostOre: 0,
      attempts,
      ...budgetBlocked ? { code: "budget_exceeded" } : {},
      errorMessage: budgetBlocked ? BUDGET_EXHAUSTED_MESSAGE : "Betalt niv\xE5 er valgt, men ingen gyldig betalt API-n\xF8kkel er tilgjengelig. Legg inn n\xF8kkel i \xD8konomi & Motorer, eller bytt til Gratis Studio."
    };
  }
  const isVercel = Boolean(process.env.VERCEL);
  const overallDeadline = Date.now() + (isVercel ? 42e3 : 12e4);
  const remainingMs = () => overallDeadline - Date.now();
  const hitZeroGpu1 = await runStep(
    "FLUX.1 [schnell] \xB7 HuggingFace ZeroGPU (Gratis)",
    false,
    () => generateViaGradioFluxSpace(
      "black-forest-labs/FLUX.1-schnell",
      input,
      keys.hfToken,
      isVercel ? 18e3 : 35e3
    )
  );
  if (hitZeroGpu1) return hitZeroGpu1;
  if (attempts.length > 0 && attempts.every((a) => isNetworkSandboxBlockedError(a.error || ""))) {
    return {
      ok: false,
      sandboxRestricted: true,
      allowBrowserFallback: true,
      attempts,
      errorMessage: "Server kj\xF8rer i nettverksisolert sandkasse \u2013 ruter direkte via nettleser."
    };
  }
  if (!isVercel && remainingMs() > 22e3) {
    const hitZeroGpu2 = await runStep(
      "FLUX.1 Merged \xB7 HuggingFace ZeroGPU (Gratis)",
      false,
      () => generateViaGradioFluxSpace(
        "multimodalart/FLUX.1-merged",
        input,
        keys.hfToken,
        32e3
      )
    );
    if (hitZeroGpu2) return hitZeroGpu2;
  }
  if (!isVercel && remainingMs() > 2e4) {
    const hitPollinations = await runStep(
      "Pollinations \xB7 FLUX (Gratis)",
      false,
      () => generateViaPollinationsServer(input)
    );
    if (hitPollinations) return hitPollinations;
  }
  if (remainingMs() > 14e3) {
    const hordeBudget = Math.min(isVercel ? 22e3 : 52e3, remainingMs() - 2e3);
    const hitHorde = await runStep(
      "AI Horde \xB7 FLUX/SDXL GPU (Gratis)",
      false,
      () => generateViaAiHorde(input, hordeBudget)
    );
    if (hitHorde) return hitHorde;
  }
  const allBlocked = attempts.every(
    (a) => isNetworkSandboxBlockedError(a.error || "")
  );
  const allowBrowserFallback = wantsPaid ? !hasPaidKey : true;
  return {
    ok: false,
    sandboxRestricted: allBlocked,
    allowBrowserFallback,
    actualCostNok: 0,
    actualCostOre: 0,
    attempts,
    errorMessage: wantsPaid ? "Kunne ikke fullf\xF8re betalt generering med tilgjengelige n\xF8kler. Sjekk n\xF8kkel/kvote eller bytt niv\xE5." : "Alle gratis AI-motorer p\xE5 serveren er i k\xF8 akkurat n\xE5. Pr\xF8v igjen eller legg inn gratis HF_TOKEN / FAL_KEY."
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
  const verdict = await checkPostRequestAsync(getClientIp(req.headers, req.socket?.remoteAddress), pin);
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

// server/validation.ts
var MAX_PROMPT_CHARS = 4e3;
var MIN_DIMENSION = 256;
var MAX_DIMENSION = 4096;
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
var PROVIDER_IDS = ["builtin_free", "fal", "together", "openai", "gemini"];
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
function checkNumber(v, field, min, max, integer = false) {
  if (absent(v)) return null;
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isFinite(n)) return `\xAB${field}\xBB m\xE5 v\xE6re et tall.`;
  if (integer && !Number.isInteger(n)) return `\xAB${field}\xBB m\xE5 v\xE6re et heltall.`;
  if (n < min || n > max) return `\xAB${field}\xBB m\xE5 v\xE6re mellom ${min} og ${max}.`;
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
function checkApiKeys(v) {
  if (absent(v)) return null;
  if (!isPlainObject(v)) return "\xABapiKeys\xBB m\xE5 v\xE6re et objekt.";
  for (const [k, val] of Object.entries(v)) {
    const err = checkString(val, `apiKeys.${k}`, MAX_KEY_CHARS);
    if (err) return err;
  }
  return null;
}
function checkBodyObject(body) {
  return isPlainObject(body) ? null : "Ugyldig foresp\xF8rsel: JSON-objekt forventet.";
}
function validateGenerateBody(body) {
  const objErr = checkBodyObject(body);
  if (objErr) return objErr;
  const b = body;
  const dimErr = firstError(
    checkNumber(b.width, "width", MIN_DIMENSION, MAX_DIMENSION),
    checkNumber(b.height, "height", MIN_DIMENSION, MAX_DIMENSION)
  );
  if (dimErr) return dimErr;
  const w = Number(b.width || 1024);
  const h = Number(b.height || 1024);
  if (w * h > MAX_PIXELS) {
    return `Bildest\xF8rrelsen er for stor (maks ${MAX_PIXELS.toLocaleString("nb-NO")} piksler totalt).`;
  }
  return firstError(
    checkString(b.masterPrompt, "masterPrompt", MAX_PROMPT_CHARS),
    checkString(b.negativePrompt, "negativePrompt", MAX_PROMPT_CHARS),
    checkNumber(b.seed, "seed", -MAX_SEED, MAX_SEED),
    checkEnum(b.qualityTier, "qualityTier", QUALITY_TIER_IDS),
    checkEnum(b.activeProvider, "activeProvider", PROVIDER_IDS),
    checkEnum(b.selectedModelId, "selectedModelId", ALLOWED_MODEL_IDS),
    checkImageDataUrl(b.referenceImageDataUrl, "referenceImageDataUrl", false),
    checkPin(b),
    checkApiKeys(b.apiKeys)
  );
}

// server/vercel/generate.ts
async function handler(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, errorMessage: "Kun POST st\xF8ttes" });
    return;
  }
  if (await rejectIfRateLimited(req, res)) return;
  if (rejectIfInvalid(req, res, validateGenerateBody)) return;
  try {
    const body = await readJsonBody(req);
    const output = await executeServerImageSynthesis({
      masterPrompt: String(body.masterPrompt || ""),
      negativePrompt: String(body.negativePrompt || ""),
      width: Number(body.width || 1024),
      height: Number(body.height || 1024),
      seed: Number(body.seed || 123456),
      qualityTier: body.qualityTier || "free",
      selectedModelId: body.selectedModelId,
      referenceImageDataUrl: body.referenceImageDataUrl || null,
      activeProvider: body.activeProvider,
      accessPin: body.accessPin,
      apiKeys: body.apiKeys || {}
    });
    sendJson(res, 200, output);
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      allowBrowserFallback: true,
      attempts: [],
      actualCostNok: 0,
      actualCostOre: 0,
      errorMessage: error instanceof Error ? error.message : "Serverfeil under bildegenerering"
    });
  }
}
export {
  handler as default
};
