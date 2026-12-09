// Auto-bundled ESM Serverless Function for Vercel (zero relative .ts imports)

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
  const tierCost = computeTierCost(input.qualityTier);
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
  if (keys.falKey?.trim() && (wantsPaid || input.activeProvider === "fal")) {
    const falLabel = input.referenceImageDataUrl ? wantsPaid ? "fal.ai \xB7 FLUX.1 Kontext [Pro] (Bilderedigering)" : "fal.ai \xB7 FLUX.1 Kontext (Bilderedigering)" : input.selectedModelId === "fal-ai/ideogram/v3" ? "fal.ai \xB7 Ideogram V3" : input.selectedModelId === "fal-ai/recraft-v3" ? "fal.ai \xB7 Recraft V3" : input.qualityTier === "draft" ? "fal.ai \xB7 FLUX.1 [schnell]" : input.qualityTier === "master_4k" ? "fal.ai \xB7 FLUX 1.1 [pro] Ultra (4K)" : "fal.ai \xB7 FLUX 1.1 [pro] HD";
    const hit = await runStep(
      falLabel,
      true,
      () => generateViaFalServer(input, keys.falKey)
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
      () => generateViaTogetherServer(input, keys.togetherKey)
    );
    if (hit) return hit;
  }
  if (wantsPaid && keys.openaiKey?.trim()) {
    const hit = await runStep(
      "OpenAI \xB7 DALL\xB7E 3 HD",
      true,
      () => generateViaOpenAIServer(input, keys.openaiKey)
    );
    if (hit) return hit;
  }
  if (wantsPaid && keys.geminiKey?.trim()) {
    const hit = await runStep(
      "Google Imagen 3",
      true,
      () => generateViaGeminiServer(input, keys.geminiKey)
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
      errorMessage: "Betalt niv\xE5 er valgt, men ingen gyldig betalt API-n\xF8kkel er tilgjengelig. Legg inn n\xF8kkel i \xD8konomi & Motorer, eller bytt til Gratis Studio."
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
var postLimiter = createWindowLimiter({
  max: envInt("RATE_LIMIT_POST_PER_MIN", 30),
  windowMs: 6e4
});
var pinFailLimiter = createWindowLimiter({
  max: envInt("RATE_LIMIT_PIN_FAILS", 8),
  windowMs: 10 * 6e4
});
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
  const verdict = checkPostRequest(getClientIp(req.headers, req.socket?.remoteAddress), pin);
  if (verdict.ok === false) {
    res.setHeader("Retry-After", String(verdict.retryAfterSec));
    sendJson(res, 429, { ok: false, errorMessage: verdict.errorMessage });
    return true;
  }
  return false;
}

// server/vercel/generate.ts
async function handler(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, errorMessage: "Kun POST st\xF8ttes" });
    return;
  }
  if (await rejectIfRateLimited(req, res)) return;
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
