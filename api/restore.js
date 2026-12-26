// Auto-bundled ESM Serverless Function for Vercel (zero relative .ts imports)

// server/accountKeys.ts
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

// agents/accountKeys.ts
var ACCOUNT_KEY_FIELDS = ["falKey", "togetherKey", "openaiKey", "geminiKey"];
var MARK = "konto:";
var isSavedKey = (value) => typeof value === "string" && value.startsWith(MARK);

// server/accountKeys.ts
var FETCH_FAILED = "Fikk ikke hentet n\xF8kkelen fra kontoen din. Last siden p\xE5 nytt, og pr\xF8v igjen.";
function getConfig() {
  const secret = process.env.API_KEY_ENCRYPTION_SECRET?.trim();
  const url = process.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const publicKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!secret || secret.length < 32 || !url || !publicKey) return null;
  return { cipherKey: createHash("sha256").update(secret).digest(), url, publicKey };
}
var aad = (userId, field) => Buffer.from(`${userId}:${field}`);
function decryptKey(cipherKey, userId, field, stored) {
  if (!stored.startsWith("v1.")) throw new Error("Ukjent format");
  const raw = Buffer.from(stored.slice(3), "base64");
  const decipher = createDecipheriv("aes-256-gcm", cipherKey, raw.subarray(0, 12), { authTagLength: 16 }).setAAD(aad(userId, field)).setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
}
async function table(config, authorization, query, init = {}) {
  const res = await fetch(`${config.url}/rest/v1/user_api_keys?${query}`, {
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
var bearer = (headers) => headers.authorization?.startsWith("Bearer ") ? headers.authorization : null;
async function withAccountKeys(headers, body) {
  const top = body;
  const nested = top.apiKeys && typeof top.apiKeys === "object" ? top.apiKeys : {};
  const wanted = ACCOUNT_KEY_FIELDS.filter((field) => isSavedKey(top[field]) || isSavedKey(nested[field]));
  if (!wanted.length) return body;
  const config = getConfig();
  const authorization = bearer(headers);
  if (!config || !authorization) throw new Error(FETCH_FAILED);
  const real = {};
  try {
    const res = await table(config, authorization, `select=user_id,provider,ciphertext&provider=in.(${wanted.join(",")})`);
    for (const row of await res.json()) {
      real[row.provider] = decryptKey(config.cipherKey, row.user_id, row.provider, row.ciphertext);
    }
  } catch (error) {
    console.error("N\xF8kkellager:", error instanceof Error ? error.message : error);
    throw new Error(FETCH_FAILED);
  }
  const swap = (source) => {
    const out = { ...source };
    for (const field of wanted) if (isSavedKey(out[field])) out[field] = real[field] ?? "";
    return out;
  };
  return { ...swap(top), ...top.apiKeys ? { apiKeys: swap(nested) } : {} };
}

// src/services/photoRestore/prompts.ts
var RESTORE_MODEL = { id: "nano_banana", variantId: "2k" };
var KEEP = "Keep every person's identity, face, expression, age, hair, body, pose and clothing exactly as in the photo. Do not add, remove or beautify anyone. Keep all text, the framing and the composition unchanged.";
var RESTORE_PROMPTS = {
  repair: `Restore this old photograph. Remove scratches, stains, creases, dust and paper texture, repair fading, and fill damaged areas to match their surroundings. This is a restoration, not a new picture. ${KEEP} Where a face is unclear, leave it soft instead of inventing features. If the photo is black and white, keep it black and white.`,
  colorize: `Colorize this old photograph with natural, muted colors that fit the period. Change only the color. ${KEEP}`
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

// server/auth.ts
function isRequestPinAuthorized(providedPin) {
  const required = process.env.STUDIO_ACCESS_CODE?.trim();
  if (!required) return true;
  if (!providedPin) return false;
  return providedPin.trim() === required;
}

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
function explainFalError(status, body, modelName) {
  if (/content_policy_violation/i.test(body)) {
    return `${modelName} sitt innholdsfilter stoppet bildet. Pr\xF8v \xE5 formulere det annerledes, eller velg en annen modell.`;
  }
  if (/exhausted balance|insufficient (?:balance|credit|funds)/i.test(body) || status === 402) {
    return "Kontoen hos fal.ai er tom. Fyll p\xE5 hos fal.ai, eller velg Gratis.";
  }
  if (status === 401 || status === 403) {
    return `fal.ai godtok ikke n\xF8kkelen for ${modelName}. Sjekk n\xF8kkelen under Innstillinger & N\xF8kler.`;
  }
  if (status === 429) return `${modelName} har for mange foresp\xF8rsler akkurat n\xE5. Pr\xF8v igjen om litt.`;
  if (status === 504) return `${modelName} brukte for lang tid. Pr\xF8v igjen, eller velg en raskere modell.`;
  return `${modelName} svarte med feil ${status}: ${body.slice(0, 160)}`;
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

// server/photoRestore.ts
async function executePhotoRestore(input) {
  if (!input.imageDataUrl?.startsWith("data:image/")) {
    return { ok: false, errorMessage: "Bildet mangler. Velg det p\xE5 nytt." };
  }
  const masterPrompt = Object.hasOwn(RESTORE_PROMPTS, input.task) ? RESTORE_PROMPTS[input.task] : null;
  if (!masterPrompt) return { ok: false, errorMessage: "Ukjent valg." };
  if (input.imageModel === "flux_free") return { ok: false, useFreeModels: true };
  const chosen = isImageModelId(input.imageModel) && isPaidImageModel(input.imageModel) ? input.imageModel : null;
  if (chosen && getImageModelBlock(chosen, { hasFalKey: true, hasOwnPhoto: true })) {
    return { ok: false, errorMessage: `${IMAGE_MODELS[chosen].name} kan ikke endre bilder. Velg en annen modell.` };
  }
  const falKey = input.falKey?.trim() || (isRequestPinAuthorized(input.accessPin) ? process.env.FAL_KEY?.trim() : "") || "";
  if (!falKey) {
    return chosen ? { ok: false, errorMessage: `${IMAGE_MODELS[chosen].name} trenger en n\xF8kkel fra fal.ai. Legg den inn, eller velg gratis.` } : { ok: false, useFreeModels: true };
  }
  const result = await generateViaCatalogModel(
    {
      masterPrompt,
      width: 1024,
      height: 1024,
      seed: Math.abs(Math.floor(Number(input.seed) || 0)) % 2147483647,
      referenceImageDataUrl: input.imageDataUrl
    },
    chosen ?? RESTORE_MODEL.id,
    chosen ? input.imageModelVariant : RESTORE_MODEL.variantId,
    falKey
  );
  return { ok: true, ...result };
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

// server/vercel/restore.ts
async function handler(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, errorMessage: "Kun POST st\xF8ttes" });
    return;
  }
  try {
    const body = await withAccountKeys(req.headers, await readJsonBody(req));
    sendJson(res, 200, await executePhotoRestore(body));
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      errorMessage: error instanceof Error ? error.message : "Bildet ble ikke reparert. Pr\xF8v igjen."
    });
  }
}
export {
  handler as default
};
