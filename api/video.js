// Auto-bundled ESM Serverless Function for Vercel (zero relative .ts imports)

// server/accountKeys.ts
import { createCipheriv, createDecipheriv, createHash as createHash2, randomBytes } from "crypto";

// agents/accountKeys.ts
var ACCOUNT_KEY_FIELDS = ["falKey", "togetherKey", "openaiKey", "geminiKey"];
var MARK = "konto:";
var isSavedKey = (value) => typeof value === "string" && value.startsWith(MARK);
var SHARED_KEY = `${MARK}*delt`;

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

// server/accountKeys.ts
var KeyError = class extends Error {
};
function publicErrorMessage(error, fallback) {
  if (error instanceof KeyError) return error.message;
  console.error(fallback, error);
  return fallback;
}
var FETCH_FAILED = "Fikk ikke hentet n\xF8kkelen fra kontoen din. Last siden p\xE5 nytt, og pr\xF8v igjen.";
function getConfig() {
  const secret = process.env.API_KEY_ENCRYPTION_SECRET?.trim();
  const server = accountServer();
  if (!secret || secret.length < 32 || !server) return null;
  return { cipherKey: createHash2("sha256").update(secret).digest(), ...server };
}
var aad = (userId, field) => Buffer.from(`${userId}:${field}`);
function decryptKey(cipherKey, userId, field, stored) {
  if (!stored.startsWith("v1.")) throw new Error("Ukjent format");
  const raw = Buffer.from(stored.slice(3), "base64");
  const decipher = createDecipheriv("aes-256-gcm", cipherKey, raw.subarray(0, 12), { authTagLength: 16 }).setAAD(aad(userId, field)).setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
}
var table = (config, authorization, query, init) => rest(config, authorization, `user_api_keys?${query}`, init);
var rpc = (config, authorization, name, args) => rest(config, authorization, `rpc/${name}`, { method: "POST", body: JSON.stringify(args) });
async function rest(config, authorization, path, init = {}) {
  const res = await fetch(`${config.url}/rest/v1/${path}`, {
    method: init.method ?? "GET",
    headers: {
      apikey: config.publicKey,
      Authorization: authorization,
      "Content-Type": "application/json",
      ...init.prefer ? { Prefer: init.prefer } : {}
    },
    body: init.body,
    signal: AbortSignal.timeout(8e3)
  });
  if (!res.ok) throw new Error(`N\xF8kkellageret svarte ${res.status}`);
  return res;
}
async function withAccountKeys(headers, body) {
  const top = body;
  const nested = top.apiKeys && typeof top.apiKeys === "object" ? top.apiKeys : {};
  const wanted = ACCOUNT_KEY_FIELDS.filter((field) => isSavedKey(top[field]) || isSavedKey(nested[field]));
  if (!wanted.length) return body;
  const config = getConfig();
  const authorization = bearer(headers);
  if (!config || !authorization) throw new KeyError(FETCH_FAILED);
  const real = {};
  const own = wanted.filter((field) => top[field] !== SHARED_KEY && nested[field] !== SHARED_KEY);
  try {
    if (own.length) {
      const res = await table(config, authorization, `select=user_id,provider,ciphertext&provider=in.(${own.join(",")})`);
      for (const row of await res.json()) {
        real[row.provider] = decryptKey(config.cipherKey, row.user_id, row.provider, row.ciphertext);
      }
    }
  } catch (error) {
    console.error("N\xF8kkellager:", error instanceof Error ? error.message : error);
    throw new KeyError(FETCH_FAILED);
  }
  return replaceMarks(body, (field) => real[field] ?? "");
}
function replaceMarks(body, valueFor) {
  const swap = (source) => {
    const out = { ...source };
    for (const field of ACCOUNT_KEY_FIELDS) if (isSavedKey(out[field])) out[field] = valueFor(field, out[field]);
    return out;
  };
  const top = body;
  const nested = top.apiKeys;
  return {
    ...swap(top),
    ...nested && typeof nested === "object" ? { apiKeys: swap(nested) } : {}
  };
}
var MAYBE_CHARGED = /abort|tidsavbrudd|ha tatt betalt/i;
function chargedOre(output, priceOre) {
  const errors = [output.errorMessage, ...(output.attempts ?? []).map((a) => a.error)];
  if (errors.some((text) => text && MAYBE_CHARGED.test(text))) return Math.max(priceOre, paidOre(output));
  return output.ok ? paidOre(output) : 0;
}
var paidOre = (output) => Math.ceil(output.actualCostOre ?? output.costOre ?? (output.costNok ?? 0) * 100);
var kroner = (ore) => `${(ore / 100).toLocaleString("nb-NO", { maximumFractionDigits: 2 })} kr`;
async function runWithAccountKeys(headers, body, priceOre, run) {
  if (priceOre <= 0) return run(replaceMarks(body, () => ""));
  let borrowed = false;
  replaceMarks(body, (_field, mark) => {
    borrowed ||= mark === SHARED_KEY;
    return mark;
  });
  const withOwn = await withAccountKeys(headers, borrowed ? replaceMarks(body, (_f, mark) => mark === SHARED_KEY ? "" : mark) : body);
  if (!borrowed) return run(withOwn);
  const config = getConfig();
  const authorization = bearer(headers);
  if (!config || !authorization) throw new KeyError(FETCH_FAILED);
  const code = randomBytes(32).toString("hex");
  let loan;
  let falKey;
  try {
    const res = await rpc(config, authorization, "reserve_shared_key", {
      price_ore: Math.ceil(priceOre),
      new_settle_hash: createHash2("sha256").update(code).digest("hex")
    });
    loan = await res.json();
    falKey = loan.problem ? "" : decryptKey(config.cipherKey, loan.userId, "falKey", loan.ciphertext);
  } catch (error) {
    console.error("Delt n\xF8kkel:", error instanceof Error ? error.message : error);
    throw new KeyError(FETCH_FAILED);
  }
  if (loan.problem === "limit") {
    throw new KeyError(
      `Dette koster ca. ${kroner(priceOre)}, og du har brukt ${kroner(loan.usedOre)} av ${kroner(loan.limitOre)} denne m\xE5neden. Velg en billigere modell eller gratis, eller be eieren om \xE5 \xF8ke grensen.`
    );
  }
  if (loan.problem) throw new KeyError("fal.ai-n\xF8kkelen deles ikke lenger. Velg gratis, eller legg inn din egen n\xF8kkel.");
  const source = body;
  const ready = source.apiKeys?.falKey === SHARED_KEY ? { ...withOwn, apiKeys: { ...withOwn.apiKeys, falKey } } : { ...withOwn, falKey };
  const settle = async (output) => {
    const actual = chargedOre(output, Math.ceil(priceOre));
    if (actual === Math.ceil(priceOre)) return;
    await rpc(config, authorization, "settle_shared_key", { usage_id: loan.id, settle_code: code, actual_ore: actual }).catch((error) => console.error("Delt n\xF8kkel:", error instanceof Error ? error.message : error));
  };
  try {
    const output = await run(ready);
    await settle(output);
    return output;
  } catch (error) {
    await settle({ ok: false, errorMessage: error instanceof Error ? error.message : "" });
    throw error;
  }
}

// agents/studio-graph/imageModels.ts
var USD_TO_NOK = 10;
var FAL_RULES = {
  label: "Regler hos fal.ai",
  url: "https://fal.ai/legal/acceptable-use-policy"
};
var BFL_RULES = {
  label: "Regler hos Black Forest Labs",
  url: "https://bfl.ai/legal/usage-policy"
};
var IMAGE_MODELS = {
  flux_free: {
    id: "flux_free",
    name: "FLUX.1 schnell",
    maker: "Black Forest Labs",
    tagline: "Gratis. Fin til \xE5 pr\xF8ve ut ideer.",
    chooseWhen: "Pr\xF8v ut ideer uten \xE5 betale. Tekst, hender og mange personer blir ofte feil.",
    chooseWhenEditing: "Endrer bildet uten \xE5 koste noe. Kan v\xE6re treg, eller opptatt n\xE5r mange bruker den.",
    bestFor: ["Raske utkast", "Enkle motiver, landskap og stemning"],
    weakerAt: [
      "Tekst i bildet blir ofte feil",
      "Hender, mange personer og lange beskrivelser",
      "Delt gratisk\xF8: kan v\xE6re treg, og en annen gratismodell kan ta over n\xE5r k\xF8en er full"
    ],
    contentNote: "Gratistjenestene har egne filtre og regler, og de kan variere. De samme grensene gjelder for deg.",
    text: "svak",
    supportsOwnPhoto: true,
    supportsSeed: true,
    maxSizeLabel: "Ca. 1 megapiksel",
    speedLabel: "Noen sekunder, lenger ved k\xF8",
    variants: [],
    sources: [BFL_RULES]
  },
  flux3: {
    id: "flux3",
    name: "FLUX 3",
    maker: "Black Forest Labs",
    tagline: "Naturtro bilder med god kontroll p\xE5 komposisjonen.",
    chooseWhen: "N\xE5r bildet skal se ut som et ekte foto: portrett, natur eller en bestemt komposisjon.",
    chooseWhenEditing: "N\xE5r det endrede bildet fortsatt skal se ut som et ekte foto.",
    bestFor: ["Fotorealisme, portrett og natur", "Scener der plasseringen betyr noe", "Endre egne bilder"],
    weakerAt: ["Kan ikke gjenta n\xF8yaktig samme bilde med seed"],
    contentNote: "Black Forest Labs krever dokumentert samtykke f\xF8r ekte personer vises p\xE5 en intim, nedverdigende eller villedende m\xE5te.",
    text: "god",
    supportsOwnPhoto: true,
    supportsSeed: false,
    maxSizeLabel: "Ca. 1 megapiksel her",
    speedLabel: "Ikke oppgitt",
    variants: [{ id: "standard", label: "Standard", usd: 0.048 }],
    sources: [
      { label: "FLUX 3 hos fal.ai", url: "https://fal.ai/models/blackforestlabs/flux-3/text-to-image" },
      BFL_RULES
    ]
  },
  nano_banana: {
    id: "nano_banana",
    name: "Nano Banana 3",
    maker: "Google",
    tagline: "Allsidig, og sterk p\xE5 \xE5 endre egne bilder.",
    chooseWhen: "Allsidig. Forst\xE5r lange beskrivelser og klarer litt tekst. Bruker rundt 20 sekunder.",
    chooseWhenEditing: "N\xE5r du vil endre flere ting samtidig. Forst\xE5r vanlige ord og lange beskrivelser.",
    bestFor: ["Endre egne bilder med vanlige ord", "Lange og sammensatte beskrivelser", "Bilder med litt tekst"],
    weakerAt: ["Bruker rundt 20 sekunder", "Prisen varierer litt fra bilde til bilde"],
    contentNote: "Google forbyr blant annet seksuelt innhold og \xE5 utgi seg for \xE5 v\xE6re andre. Kunst og undervisning kan ha unntak.",
    text: "god",
    supportsOwnPhoto: true,
    supportsSeed: true,
    maxSizeLabel: "2K her",
    speedLabel: "Ca. 20 sekunder",
    variants: [
      { id: "1k", label: "Standard (1K)", usd: 0.04 },
      { id: "2k", label: "H\xF8y oppl\xF8sning (2K)", usd: 0.059 }
    ],
    sources: [
      { label: "Nano Banana 3 hos fal.ai", url: "https://fal.ai/models/google/nano-banana-3" },
      { label: "Regler hos Google", url: "https://policies.google.com/terms/generative-ai/use-policy" }
    ]
  },
  gpt_image: {
    id: "gpt_image",
    name: "GPT Image 2.6",
    maker: "OpenAI",
    tagline: "God p\xE5 \xE5 f\xF8lge detaljerte instrukser.",
    chooseWhen: "N\xE5r mange bestemte ting skal v\xE6re med, eller til infografikk og tegneserier. Er treg.",
    bestFor: ["Mange bestemte ting i samme bilde", "Infografikk, tegneserier og forklarende bilder"],
    weakerAt: ["Treg, og h\xF8y kvalitet kan ta n\xE6r ett minutt", "Kan ikke gjenta n\xF8yaktig samme bilde med seed"],
    contentNote: "OpenAI forbyr \xE5 bruke ekte personers utseende uten samtykke n\xE5r bildet kan oppfattes som ekte.",
    text: "sv\xE6rt god",
    supportsOwnPhoto: false,
    supportsSeed: false,
    maxSizeLabel: "Ca. 2 megapiksler her",
    speedLabel: "Ca. 40 sekunder",
    variants: [
      { id: "low", label: "Enkel kvalitet", usd: 0.025 },
      { id: "high", label: "H\xF8y kvalitet", usd: 0.055 }
    ],
    sources: [
      { label: "GPT Image 2.6 hos fal.ai", url: "https://fal.ai/models/openai/gpt-image-2.6/flare/text-to-image" },
      { label: "Regler hos OpenAI", url: "https://openai.com/policies/usage-policies/" }
    ]
  },
  ideogram: {
    id: "ideogram",
    name: "Ideogram 4.6",
    maker: "Ideogram",
    tagline: "F\xF8rstevalget n\xE5r bildet skal ha tekst.",
    chooseWhen: "N\xE5r bildet skal ha tekst: plakat, invitasjon, kort eller skilt. Se over \xE6, \xF8 og \xE5.",
    bestFor: ["Plakater, invitasjoner, kort og skilt", "Overskrifter og lengre tekst i bildet"],
    weakerAt: ["Kan ikke endre egne bilder her", "Se over norsk tekst og \xE6, \xF8 og \xE5 f\xF8r du skriver ut"],
    contentNote: "F\xF8lger fal.ai sine regler og filter.",
    text: "sv\xE6rt god",
    supportsOwnPhoto: false,
    supportsSeed: true,
    maxSizeLabel: "Ca. 2 megapiksler her",
    speedLabel: "Ikke oppgitt",
    variants: [
      { id: "medium", label: "Standard", usd: 0.06 },
      { id: "low", label: "Enkel kvalitet", usd: 0.03 },
      { id: "high", label: "H\xF8y kvalitet", usd: 0.1 }
    ],
    sources: [{ label: "Ideogram 4.6 hos fal.ai", url: "https://fal.ai/models/ideogram/v4.6" }, FAL_RULES]
  },
  recraft: {
    id: "recraft",
    name: "Recraft V4.1",
    maker: "Recraft",
    tagline: "Laget for logo, ikoner og ren grafikk.",
    chooseWhen: "N\xE5r du trenger en logo, et ikon eller en enkel tegning med rene farger.",
    bestFor: ["Logoer, ikoner og merker", "Flate illustrasjoner med rene farger"],
    weakerAt: ["Kan ikke endre egne bilder her", "Leverer et vanlig bilde her, ikke en vektorfil"],
    contentNote: "F\xF8lger fal.ai sine regler og filter. Ikke bruk andres varemerker i egen logo.",
    text: "god",
    supportsOwnPhoto: false,
    supportsSeed: false,
    maxSizeLabel: "Ca. 1 megapiksel",
    speedLabel: "Ikke oppgitt",
    variants: [{ id: "standard", label: "Standard", usd: 0.035 }],
    sources: [
      { label: "Recraft V4.1 hos fal.ai", url: "https://fal.ai/models/fal-ai/recraft/v4.1/text-to-image" },
      FAL_RULES
    ]
  },
  seedream: {
    id: "seedream",
    name: "Seedream 5.5",
    maker: "ByteDance",
    tagline: "Mange piksler for pengene.",
    chooseWhen: "N\xE5r bildet skal v\xE6re stort nok til utskrift, uten \xE5 koste mye.",
    bestFor: ["Store bilder til utskrift", "Foto og illustrasjon til lav pris"],
    weakerAt: ["Kan ikke endre egne bilder her", "Kan ikke gjenta n\xF8yaktig samme bilde med seed"],
    contentNote: "F\xF8lger fal.ai sine regler og filter.",
    text: "god",
    supportsOwnPhoto: false,
    supportsSeed: false,
    maxSizeLabel: "Ca. 4 megapiksler her",
    speedLabel: "Ikke oppgitt",
    variants: [
      { id: "standard", label: "Standard (2 MP)", usd: 0.03 },
      { id: "large", label: "Stor (4 MP)", usd: 0.0525 }
    ],
    sources: [
      { label: "Seedream 5.5 hos fal.ai", url: "https://fal.ai/models/bytedance/seedream/v5.5/text-to-image" },
      FAL_RULES
    ]
  },
  kontext: {
    id: "kontext",
    name: "FLUX.1 Kontext pro",
    maker: "Black Forest Labs",
    tagline: "Endrer bildet ditt og lar resten v\xE6re i fred.",
    chooseWhen: "N\xE5r \xE9n ting skal endres, som bakgrunn, kl\xE6r eller lys, og ansiktet skal v\xE6re likt.",
    bestFor: ["Bytte bakgrunn, kl\xE6r eller lys", "Beholde ansiktet i et portrett"],
    weakerAt: ["Virker bare med et opplastet bilde", "Eldre modell enn Nano Banana 3 og FLUX 3"],
    contentNote: "Black Forest Labs krever dokumentert samtykke f\xF8r ekte personer vises p\xE5 en intim, nedverdigende eller villedende m\xE5te.",
    text: "god",
    supportsOwnPhoto: true,
    requiresOwnPhoto: true,
    supportsSeed: true,
    maxSizeLabel: "Ca. 1 megapiksel",
    speedLabel: "Ikke oppgitt",
    variants: [{ id: "standard", label: "Standard", usd: 0.04 }],
    sources: [
      { label: "Kontext hos fal.ai", url: "https://fal.ai/models/fal-ai/flux-pro/kontext" },
      BFL_RULES
    ]
  }
};
function isImageModelId(value) {
  return value === "auto" || typeof value === "string" && Object.hasOwn(IMAGE_MODELS, value);
}
function isPaidImageModel(id) {
  return isImageModelId(id) && id !== "auto" && id !== "flux_free";
}
function getImageModelVariant(id, variantId) {
  const { variants } = IMAGE_MODELS[id];
  return variants.find((v) => v.id === variantId) ?? variants[0];
}
function usdToOre(usd) {
  return Math.round(usd * USD_TO_NOK * 100);
}
function getImageModelCostOre(id, variantId) {
  return isPaidImageModel(id) ? usdToOre(getImageModelVariant(id, variantId).usd) : 0;
}

// src/services/photoRestore/prompts.ts
var RESTORE_MODEL = { id: "nano_banana", variantId: "2k" };
var KEEP = "Keep every person's identity, face, expression, age, hair, body, pose and clothing exactly as in the photo. Do not add, remove or beautify anyone. Keep all text, the framing and the composition unchanged.";
var RESTORE_PROMPTS = {
  repair: `Restore this old photograph. Remove scratches, stains, creases, dust and paper texture, repair fading, and fill damaged areas to match their surroundings. This is a restoration, not a new picture. ${KEEP} Where a face is unclear, leave it soft instead of inventing features. If the photo is black and white, keep it black and white.`,
  colorize: `Colorize this old photograph with natural, muted colors that fit the period. Change only the color. ${KEEP}`
};

// server/photoRestore.ts
var RESTORE_MODEL_PRICE_ORE = getImageModelCostOre(RESTORE_MODEL.id, RESTORE_MODEL.variantId);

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
function detectPromptLanguage(input) {
  const hasNoChars = /[æøåÆØÅ]/.test(input);
  const hasNoWords = NORWEGIAN_INDICATOR_WORDS.test(input);
  NORWEGIAN_INDICATOR_WORDS.lastIndex = 0;
  const hasEnWords = /\b(the|a|an|of|and|in|on|with|cinematic|portrait|lighting|mountain|sunset|standing|wearing)\b/i.test(input);
  if ((hasNoChars || hasNoWords) && hasEnWords) return "mixed";
  return hasEnWords ? "en" : "no";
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

// server/falLanguageModel.ts
var MODEL = "google/gemini-2.5-flash";
var NORWEGIAN_RULES = `Language rules:
- The text is everyday Norwegian: bokm\xE5l, nynorsk or dialect, often typed on a phone with typos, swapped or missing letters, missing \xE6\xF8\xE5, split compounds and no punctuation. Work out the intended word from the context, e.g. "Ik\xE6rne" or "klrne" = "kl\xE6rne" (the clothes), "blondeine" = "blondine" (a blonde woman), "gronn" = "gr\xF8nn" (green).
- Translate the meaning, not word by word. Watch for words that look English: "barn" = child, "tre" = tree or three, "gift" = married, "glass" on a face = glasses, "dress" = suit.
- Keep every detail the user gave: who, how many, colours, positions, and what must stay unchanged. Do not add objects, people or styles the user did not ask for.
- Never leave Norwegian words in the English text, except names of people and places and text in quotes.`;
async function askFalLanguageModel(falKey, systemPrompt, prompt, timeoutMs = 6e3) {
  const res = await fetch("https://fal.run/openrouter/router", {
    method: "POST",
    headers: { Authorization: `Key ${falKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      system_prompt: systemPrompt,
      prompt,
      temperature: 0.1,
      max_tokens: 900
    }),
    signal: AbortSignal.timeout(timeoutMs)
  }).catch((error) => {
    throw new Error(error instanceof Error && error.name === "TimeoutError" ? "Tidsavbrudd hos fal.ai" : "Fikk ikke kontakt med fal.ai");
  });
  if (!res.ok) throw new Error(`fal.ai svarte ${res.status}`);
  const data = await res.json();
  const text = data.output?.trim();
  if (!text || data.error) throw new Error(data.error || "Tomt svar fra fal.ai");
  const cost = data.usage?.cost;
  return { ok: true, text, costOre: typeof cost === "number" && cost > 0 ? usdToOre(cost) : 1 };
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
  return (await translateNorwegianSubjectWithStatus(rawPrompt)).text;
}
async function translateNorwegianSubjectWithStatus(rawPrompt) {
  const stripped = stripNorwegianCommandPrefix(rawPrompt);
  if (!stripped) return { text: "scenic Norwegian landscape", translated: true };
  const lang = detectPromptLanguage(rawPrompt);
  if (lang === "en") {
    return { text: enrichNorwegianLandmarks(stripped, rawPrompt), translated: true };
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
        return { text: finalize(joined), translated: true };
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
      return { text: finalize(txt), translated: true };
    }
  } catch {
  }
  return { text: finalize(translateNorwegianConceptToStudioEnglish(masked)), translated: false };
}

// server/studioTools.ts
var KLING_PRICE_NOK = 3.5;
var LTX_PRICE_NOK = 0.2;
var MOTION_SYSTEM_PROMPT = `You translate a Norwegian description of movement in a video into one short, precise English prompt for an image-to-video model. Return only the English text.

${NORWEGIAN_RULES}`;
async function fetchWithTimeout(url, init = {}, timeoutMs = 35e3) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
async function executeImageToVideo(input, useServerKeys = false) {
  const motionPrompt = input.motionPrompt || "subtle cinematic camera push-in, natural atmospheric movement";
  const falKey = input.falKey?.trim() || (useServerKeys ? process.env.FAL_KEY?.trim() : "") || "";
  const isPaid = input.engine === "kling_fal" || input.engine === "ltx_fal";
  const [understood, translated] = await Promise.all([
    isPaid && falKey && detectPromptLanguage(motionPrompt) !== "en" ? askFalLanguageModel(falKey, MOTION_SYSTEM_PROMPT, motionPrompt, 5e3).catch(() => null) : null,
    translateNorwegianSubjectServer(motionPrompt)
  ]);
  const translatedMotionPrompt = understood?.text ?? translated;
  const withLanguageCost = (videoNok) => Math.round(videoNok * 100 + (understood?.costOre ?? 0)) / 100;
  if (input.engine === "cinema_free") {
    return {
      ok: false,
      allowBrowserFallback: true,
      translatedMotionPrompt
    };
  }
  if (falKey && isPaid) {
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
              cfg_scale: 0.5,
              // Lyd er på som standard hos fal.ai og dobler prisen.
              generate_audio: false
            })
          },
          52e3
        );
        if (klingRes.ok) {
          const kd = await klingRes.json();
          if (kd?.video?.url) {
            return {
              ok: true,
              videoUrl: kd.video.url,
              translatedMotionPrompt,
              providerUsed: "fal.ai \xB7 Kling 2.6 Pro Video",
              costNok: withLanguageCost(KLING_PRICE_NOK)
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
          return {
            ok: true,
            videoUrl: ld.video.url,
            translatedMotionPrompt,
            providerUsed: "fal.ai \xB7 LTX-Video AI",
            costNok: withLanguageCost(LTX_PRICE_NOK)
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

// server/jobPrices.ts
function videoPriceOre(input) {
  if (input.engine === "kling_fal") return KLING_PRICE_NOK * 100;
  return input.engine === "ltx_fal" ? LTX_PRICE_NOK * 100 : 0;
}

// server/validation.ts
var MAX_TEXT_CHARS = 2e4;
var MAX_IMAGE_CHARS = 12e6;
var MAX_DIMENSION = 8192;
var MAX_DEPTH = 5;
var MAX_ITEMS = 200;
var isImageField = (name) => /image|photo|mask/i.test(name);
function check(value, name, depth) {
  if (typeof value === "string") {
    const max = isImageField(name) ? MAX_IMAGE_CHARS : MAX_TEXT_CHARS;
    return value.length > max ? `\xAB${name}\xBB er for stort.` : null;
  }
  if (typeof value === "number") return Number.isFinite(value) ? null : `\xAB${name}\xBB m\xE5 v\xE6re et tall.`;
  if (value === null || typeof value !== "object") return null;
  if (depth >= MAX_DEPTH) return "Foresp\xF8rselen er for dypt nestet.";
  const entries = Array.isArray(value) ? value.map((item) => [name, item]) : Object.entries(value);
  if (entries.length > MAX_ITEMS) return `\xAB${name}\xBB har for mange deler.`;
  for (const [key, item] of entries) {
    const problem = check(item, key, depth + 1);
    if (problem) return problem;
  }
  return null;
}
function validateRequestBody(body) {
  if (body === void 0 || body === null) return null;
  if (typeof body !== "object" || Array.isArray(body)) return "Ugyldig foresp\xF8rsel.";
  const problem = check(body, "foresp\xF8rselen", 0);
  if (problem) return problem;
  for (const side of ["width", "height"]) {
    const raw = body[side];
    if (raw === void 0 || raw === null || raw === "") continue;
    const size = Number(raw);
    if (!Number.isFinite(size) || size < 1 || size > MAX_DIMENSION) return "Ugyldig bildest\xF8rrelse.";
  }
  return null;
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
var RATE_LIMIT_MESSAGE = "Du har sendt mange foresp\xF8rsler p\xE5 kort tid. Vent litt og pr\xF8v igjen.";
var PIN_LIMIT_MESSAGE = "For mange fors\xF8k med feil kode. Vent litt og pr\xF8v igjen.";
function checkPostRequest(ip, pin) {
  const pinBlocked = pinFailLimiter.peek(ip);
  if (!pinBlocked.ok) {
    return { ...pinBlocked, errorMessage: PIN_LIMIT_MESSAGE };
  }
  const general = postLimiter.hit(ip);
  if (!general.ok) return { ...general, errorMessage: RATE_LIMIT_MESSAGE };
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
async function guardPost(headers, socketAddress, body) {
  const sentPin = body?.accessPin;
  const pin = typeof sentPin === "string" && sentPin ? sentPin : pinFromHeaders(headers);
  const verdict = await checkPostRequestAsync(getClientIp(headers, socketAddress), pin);
  if (verdict.ok === false) {
    return {
      status: 429,
      retryAfterSec: verdict.retryAfterSec,
      body: { ok: false, code: "rate_limited", allowBrowserFallback: false, errorMessage: verdict.errorMessage, error: verdict.errorMessage }
    };
  }
  const problem = validateRequestBody(body);
  if (problem) {
    return { status: 400, body: { ok: false, code: "validation", allowBrowserFallback: false, errorMessage: problem, error: problem } };
  }
  return null;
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
async function rejectPost(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
    req.body = body;
  } catch {
    sendJson(res, 400, { ok: false, code: "validation", errorMessage: "Ugyldig foresp\xF8rsel." });
    return true;
  }
  const rejection = await guardPost(req.headers, req.socket?.remoteAddress, body);
  if (!rejection) return false;
  if (rejection.retryAfterSec) res.setHeader("Retry-After", String(rejection.retryAfterSec));
  sendJson(res, rejection.status, rejection.body);
  return true;
}

// server/vercel/video.ts
async function handler(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, errorMessage: "Kun POST st\xF8ttes" });
    return;
  }
  if (await rejectPost(req, res)) return;
  try {
    const body = await readJsonBody(req);
    const useServerKeys = await mayUseServerKeys(req.headers, body.accessPin);
    const out = await runWithAccountKeys(req.headers, {
      imageDataUrl: String(body.imageDataUrl || ""),
      motionPrompt: String(body.motionPrompt || ""),
      engine: body.engine || "cinema_free",
      falKey: body.falKey,
      hfToken: body.hfToken
    }, videoPriceOre(body), (ready) => executeImageToVideo(ready, useServerKeys));
    sendJson(res, 200, out);
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      allowBrowserFallback: true,
      translatedMotionPrompt: "subtle cinematic camera movement",
      keyProblem: error instanceof KeyError,
      errorMessage: publicErrorMessage(error, "Videoen ble ikke laget. Pr\xF8v igjen.")
    });
  }
}
export {
  handler as default
};
