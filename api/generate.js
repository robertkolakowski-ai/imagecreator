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

// agents/studio-graph/catalog.ts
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
function getImageModelBlock(id, ctx) {
  if (!id || id === "auto") return null;
  const spec = IMAGE_MODELS[id];
  if (ctx.hasOwnPhoto && !spec.supportsOwnPhoto) return "no_own_photo";
  if (!ctx.hasOwnPhoto && spec.requiresOwnPhoto) return "needs_own_photo";
  if (isPaidImageModel(id) && !ctx.hasFalKey) return "needs_key";
  return null;
}
function scaledSize(input, factor, step) {
  const snap = (n) => Math.round(n * factor / step) * step;
  return { width: snap(input.width), height: snap(input.height) };
}
function buildFalModelCall(id, variantId, input) {
  const spec = IMAGE_MODELS[id];
  const variant = getImageModelVariant(id, variantId).id;
  const { prompt, seed, aspectRatio, referenceImageUrl } = input;
  if (referenceImageUrl && !spec.supportsOwnPhoto) {
    throw new Error(`${spec.name} kan ikke endre egne bilder her. Fjern bildet eller velg en annen modell.`);
  }
  if (!referenceImageUrl && spec.requiresOwnPhoto) {
    throw new Error(`${spec.name} trenger et opplastet bilde \xE5 endre.`);
  }
  switch (id) {
    case "flux3":
      return referenceImageUrl ? {
        endpoint: "blackforestlabs/flux-3/edit-image",
        body: { prompt, image_urls: [referenceImageUrl], aspect_ratio: "auto", resolution: "1k", output_format: "jpeg" }
      } : {
        endpoint: "blackforestlabs/flux-3/text-to-image",
        body: { prompt, aspect_ratio: aspectRatio, resolution: "1k", output_format: "jpeg" }
      };
    case "nano_banana": {
      const common = { prompt, seed, resolution: variant === "2k" ? "2K" : "1K", output_format: "jpeg", num_images: 1 };
      return referenceImageUrl ? {
        endpoint: "google/nano-banana-3/edit",
        body: { ...common, image_urls: [referenceImageUrl], aspect_ratio: "auto" }
      } : { endpoint: "google/nano-banana-3", body: { ...common, aspect_ratio: aspectRatio } };
    }
    case "gpt_image":
      return {
        endpoint: "openai/gpt-image-2.6/flare/text-to-image",
        body: {
          prompt,
          image_size: scaledSize(input, variant === "high" ? 1.5 : 1, 16),
          quality: variant,
          output_format: "jpeg"
        }
      };
    case "ideogram":
      return {
        endpoint: "ideogram/v4.6",
        body: { prompt, seed, image_size: scaledSize(input, 1.5, 32), quality: variant, num_images: 1 }
      };
    case "recraft":
      return {
        endpoint: "fal-ai/recraft/v4.1/text-to-image",
        body: { prompt, image_size: scaledSize(input, 1, 32) }
      };
    case "seedream":
      return {
        endpoint: "bytedance/seedream/v5.5/text-to-image",
        body: {
          prompt,
          image_size: scaledSize(input, variant === "large" ? 2 : 1.5, 32),
          output_format: "jpeg",
          watermark: false
        }
      };
    case "kontext":
      return {
        endpoint: "fal-ai/flux-pro/kontext",
        body: { prompt, seed, image_url: referenceImageUrl }
      };
  }
}

// src/services/photoRestore/prompts.ts
var RESTORE_MODEL = { id: "nano_banana", variantId: "2k" };
var KEEP = "Keep every person's identity, face, expression, age, hair, body, pose and clothing exactly as in the photo. Do not add, remove or beautify anyone. Keep all text, the framing and the composition unchanged.";
var RESTORE_PROMPTS = {
  repair: `Restore this old photograph. Remove scratches, stains, creases, dust and paper texture, repair fading, and fill damaged areas to match their surroundings. This is a restoration, not a new picture. ${KEEP} Where a face is unclear, leave it soft instead of inventing features. If the photo is black and white, keep it black and white.`,
  colorize: `Colorize this old photograph with natural, muted colors that fit the period. Change only the color. ${KEEP}`
};

// server/providers.ts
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
async function generateViaAiHorde(input, apiKey, maxWaitMs = 52e3) {
  const chosen = await pickBestOnlineHordeModel();
  const maxSide = chosen.isFlux ? 896 : 640;
  const scale = maxSide / Math.max(input.width, input.height);
  const hordeW = Math.max(384, Math.round(input.width * scale / 64) * 64);
  const hordeH = Math.max(384, Math.round(input.height * scale / 64) * 64);
  const combinedPrompt = chosen.isFlux ? input.masterPrompt.slice(0, 650) : `${input.masterPrompt.slice(0, 550)} ### ${input.negativePrompt.slice(0, 240)}`;
  const headers = {
    apikey: apiKey || "0000000000",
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
  const startedAt = Date.now();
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
    const predictTimeout = Math.max(12e3, maxWaitMs - (Date.now() - startedAt));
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
function explainFalError(status, body, modelName) {
  if (/content_policy_violation/i.test(body)) {
    return `${modelName} sitt innholdsfilter stoppet bildet. Pr\xF8v \xE5 formulere det annerledes, eller velg en annen modell.`;
  }
  if (/exhausted balance|insufficient (?:balance|credit|funds)/i.test(body) || status === 402) {
    return "Kontoen hos fal.ai er tom. Fyll p\xE5 hos fal.ai, eller velg Gratis.";
  }
  if (status === 401 || status === 403) {
    return `fal.ai godtok ikke n\xF8kkelen for ${modelName}. Sjekk den under \xABN\xF8kler og kode\xBB.`;
  }
  if (status === 429) return `${modelName} har for mange foresp\xF8rsler akkurat n\xE5. Pr\xF8v igjen om litt.`;
  if (status === 504) return `${modelName} brukte for lang tid. Pr\xF8v igjen, eller velg en raskere modell.`;
  console.error(`${modelName} svarte ${status}:`, body.slice(0, 300));
  return `${modelName} klarte ikke \xE5 lage bildet. Pr\xF8v igjen, eller velg en annen modell.`;
}
var MAX_INLINE_IMAGE_CHARS = 4e6;
async function generateViaCatalogModel(input, modelId, variantId, falKey) {
  const { name } = IMAGE_MODELS[modelId];
  const call = buildFalModelCall(modelId, variantId, {
    prompt: input.masterPrompt,
    width: input.width,
    height: input.height,
    aspectRatio: input.aspectRatio ?? "1:1",
    seed: input.seed,
    referenceImageUrl: input.referenceImageDataUrl
  });
  let status;
  let ok;
  let raw;
  try {
    const res = await fetchWithTimeout(
      `https://fal.run/${call.endpoint}`,
      {
        method: "POST",
        headers: { Authorization: `Key ${falKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(call.body)
      },
      5e4
    );
    ({ status, ok } = res);
    raw = await res.text();
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(
        `${name} brukte for lang tid. Pr\xF8v igjen eller velg en raskere modell. fal.ai kan likevel ha tatt betalt.`
      );
    }
    throw new Error(`Fikk ikke kontakt med fal.ai for ${name}. Pr\xF8v igjen.`);
  }
  if (!ok) throw new Error(explainFalError(status, raw, name));
  const data = JSON.parse(raw);
  const url = data.images?.[0]?.url;
  if (!url) throw new Error(`${name} leverte ikke noe bilde.`);
  const cost = data.usage?.cost;
  const costOre = typeof cost === "number" && cost > 0 ? usdToOre(cost) : getImageModelCostOre(modelId, variantId);
  const imageUrl = await fetchImageAsDataUrl(url, {}, 6e3).catch(() => url);
  return { imageUrl: imageUrl.length > MAX_INLINE_IMAGE_CHARS ? url : imageUrl, costOre };
}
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
async function executeServerImageSynthesis(input, useServerKeys = false) {
  const attempts = [];
  const rawKeys = input.apiKeys || {};
  const keys = {
    falKey: rawKeys.falKey?.trim() || (useServerKeys ? process.env.FAL_KEY?.trim() : "") || "",
    // HF-token er gratis-kvote (ikke betalt per generering), men serverens env-token
    // gjelder bare den som har lov til å bruke serverens nøkler.
    hfToken: rawKeys.hfToken?.trim() || (useServerKeys ? process.env.HF_TOKEN?.trim() : "") || "",
    togetherKey: rawKeys.togetherKey?.trim() || (useServerKeys ? process.env.TOGETHER_API_KEY?.trim() : "") || ""
  };
  if (isPaidImageModel(input.imageModel)) {
    const modelId = input.imageModel;
    const variant = getImageModelVariant(modelId, input.catalogModel?.variantId);
    const { name } = IMAGE_MODELS[modelId];
    const fail = (errorMessage) => ({
      ok: false,
      allowBrowserFallback: false,
      actualCostNok: 0,
      actualCostOre: 0,
      attempts,
      errorMessage
    });
    const block = getImageModelBlock(modelId, {
      hasFalKey: Boolean(keys.falKey),
      hasOwnPhoto: Boolean(input.referenceImageDataUrl)
    });
    if (block === "needs_key") {
      return fail(`${name} trenger en n\xF8kkel fra fal.ai. Legg den inn under \xABN\xF8kler og kode\xBB, eller velg Gratis.`);
    }
    const t0 = Date.now();
    try {
      const result = await generateViaCatalogModel(input, modelId, variant.id, keys.falKey);
      attempts.push({ provider: name, ok: true, ms: Date.now() - t0 });
      return {
        ok: true,
        imageUrl: result.imageUrl,
        providerUsed: name,
        paidUsed: true,
        actualCostNok: result.costOre / 100,
        actualCostOre: result.costOre,
        attempts
      };
    } catch (err) {
      return fail(err instanceof Error ? err.message : `${name} svarte ikke.`);
    }
  }
  const tierCost = computeTierCost(input.qualityTier);
  const wantsPaid = input.qualityTier !== "free" && input.imageModel !== "flux_free";
  const hasPaidKey = Boolean(keys.falKey || keys.togetherKey);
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
  const runStep = async (label, paid, fn) => {
    const t0 = Date.now();
    try {
      const imageUrl = await fn();
      attempts.push({ provider: label, ok: true, ms: Date.now() - t0 });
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
  if (keys.falKey?.trim() && wantsPaid) {
    const autoModel = input.catalogModel?.id;
    if (!input.referenceImageDataUrl && isPaidImageModel(autoModel)) {
      let costOre = 0;
      const hit2 = await runStep(IMAGE_MODELS[autoModel].name, true, async () => {
        const result = await generateViaCatalogModel(
          input,
          autoModel,
          input.catalogModel?.variantId,
          keys.falKey
        );
        costOre = result.costOre;
        return result.imageUrl;
      });
      if (hit2) return { ...hit2, actualCostOre: costOre, actualCostNok: costOre / 100 };
    }
    const falLabel = input.referenceImageDataUrl ? "fal.ai \xB7 FLUX.1 Kontext [Pro] (Bilderedigering)" : input.qualityTier === "draft" ? "fal.ai \xB7 FLUX.1 [schnell]" : input.qualityTier === "master_4k" ? "fal.ai \xB7 FLUX 1.1 [pro] Ultra (4K)" : "fal.ai \xB7 FLUX 1.1 [pro] HD";
    const hit = await runStep(
      falLabel,
      true,
      () => generateViaFalServer(input, keys.falKey)
    );
    if (hit) return hit;
  }
  if (input.referenceImageDataUrl) {
    const isVercel2 = Boolean(process.env.VERCEL);
    const editStartedAt = Date.now();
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
          // Vercel stopper etter 60 s. Bruk det som er igjen, med rom for å hente bildet.
          isVercel2 ? Math.max(2e4, 5e4 - (Date.now() - editStartedAt)) : 4e4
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
      () => generateViaTogetherServer(input, keys.togetherKey)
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
      errorMessage: "Betalt kvalitet trenger en n\xF8kkel. Legg den inn under \xABN\xF8kler og kode\xBB, eller velg Gratis."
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
      () => generateViaAiHorde(input, useServerKeys && process.env.HORDE_API_KEY?.trim() || "", hordeBudget)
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

// server/falLanguageModel.ts
var NORWEGIAN_RULES = `Language rules:
- The text is everyday Norwegian: bokm\xE5l, nynorsk or dialect, often typed on a phone with typos, swapped or missing letters, missing \xE6\xF8\xE5, split compounds and no punctuation. Work out the intended word from the context, e.g. "Ik\xE6rne" or "klrne" = "kl\xE6rne" (the clothes), "blondeine" = "blondine" (a blonde woman), "gronn" = "gr\xF8nn" (green).
- Translate the meaning, not word by word. Watch for words that look English: "barn" = child, "tre" = tree or three, "gift" = married, "glass" on a face = glasses, "dress" = suit.
- Keep every detail the user gave: who, how many, colours, positions, and what must stay unchanged. Do not add objects, people or styles the user did not ask for.
- Never leave Norwegian words in the English text, except names of people and places and text in quotes.`;

// server/studioTools.ts
var MOTION_SYSTEM_PROMPT = `You translate a Norwegian description of movement in a video into one short, precise English prompt for an image-to-video model. Return only the English text.

${NORWEGIAN_RULES}`;

// server/jobPrices.ts
function generatePriceOre(input) {
  const { imageModel, catalogModel, qualityTier = "free" } = input;
  if (isPaidImageModel(imageModel)) return getImageModelCostOre(imageModel, catalogModel?.variantId);
  if (imageModel === "flux_free" || qualityTier === "free") return 0;
  const tierOre = QUALITY_TIERS[qualityTier]?.costOre ?? 0;
  const autoModel = input.referenceImageDataUrl ? void 0 : catalogModel?.id;
  return isPaidImageModel(autoModel) ? Math.max(tierOre, getImageModelCostOre(autoModel, catalogModel?.variantId)) : tierOre;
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

// server/vercel/generate.ts
async function handler(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, errorMessage: "Kun POST st\xF8ttes" });
    return;
  }
  if (await rejectPost(req, res)) return;
  try {
    const body = await readJsonBody(req);
    const useServerKeys = await mayUseServerKeys(req.headers, body.accessPin);
    const output = await runWithAccountKeys(req.headers, {
      masterPrompt: String(body.masterPrompt || ""),
      negativePrompt: String(body.negativePrompt || ""),
      width: Number(body.width || 1024),
      height: Number(body.height || 1024),
      seed: Number(body.seed || 123456),
      qualityTier: body.qualityTier || "free",
      selectedModelId: body.selectedModelId,
      imageModel: body.imageModel,
      catalogModel: body.catalogModel,
      aspectRatio: body.aspectRatio,
      referenceImageDataUrl: body.referenceImageDataUrl || null,
      activeProvider: body.activeProvider,
      apiKeys: body.apiKeys || {}
    }, generatePriceOre(body), (ready) => executeServerImageSynthesis(ready, useServerKeys));
    sendJson(res, 200, output);
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      allowBrowserFallback: true,
      attempts: [],
      actualCostNok: 0,
      actualCostOre: 0,
      keyProblem: error instanceof KeyError,
      errorMessage: publicErrorMessage(error, "Bildet ble ikke laget. Pr\xF8v igjen.")
    });
  }
}
export {
  handler as default
};
