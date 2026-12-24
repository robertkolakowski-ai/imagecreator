// Auto-bundled ESM Serverless Function for Vercel (zero relative .ts imports)

// server/auth.ts
function isRequestPinAuthorized(providedPin) {
  const required = process.env.STUDIO_ACCESS_CODE?.trim();
  if (!required) return true;
  if (!providedPin) return false;
  return providedPin.trim() === required;
}

// server/upscale.ts
function isDataUrl(s) {
  return s.startsWith("data:image/");
}
async function executeServerUpscale(input) {
  if (!isDataUrl(input.imageDataUrl)) {
    return { ok: false, allowClientFallback: true, errorMessage: "Ugyldig bilde-dataURL" };
  }
  const pinOk = isRequestPinAuthorized(input.accessPin);
  const falKey = input.falKey?.trim() || (pinOk ? process.env.FAL_KEY?.trim() : "") || "";
  if (!falKey) {
    return {
      ok: false,
      allowClientFallback: true,
      errorMessage: "Ingen FAL_KEY konfigurert \u2013 bruker lokal oppskalering."
    };
  }
  try {
    const res = await fetch("https://fal.run/fal-ai/esrgan", {
      method: "POST",
      headers: {
        Authorization: `Key ${falKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        image_url: input.imageDataUrl,
        scale: Math.min(4, Math.max(2, Number(input.factor || 4))),
        output_format: "png"
      })
    });
    if (!res.ok) {
      const txt = await res.text();
      return {
        ok: false,
        allowClientFallback: true,
        errorMessage: `fal.ai ESRGAN HTTP ${res.status}: ${txt.slice(0, 120)}`
      };
    }
    const data = await res.json();
    const url = data?.image?.url || data?.images?.[0]?.url;
    if (!url) {
      return {
        ok: false,
        allowClientFallback: true,
        errorMessage: "Ingen URL fra fal.ai ESRGAN"
      };
    }
    const imgRes = await fetch(url);
    if (!imgRes.ok) {
      return { ok: false, allowClientFallback: true, errorMessage: "Kunne ikke hente oppskalert bilde" };
    }
    const buf = Buffer.from(await imgRes.arrayBuffer());
    const mime = imgRes.headers.get("content-type")?.split(";")[0]?.trim() || "image/png";
    return {
      ok: true,
      imageUrl: `data:${mime};base64,${buf.toString("base64")}`,
      providerUsed: "fal.ai \xB7 Real-ESRGAN 4K"
    };
  } catch (err) {
    return {
      ok: false,
      allowClientFallback: true,
      errorMessage: err instanceof Error ? err.message : "ESRGAN-feil"
    };
  }
}

// server/vercel/httpUtil.ts
async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }
  if (typeof req.body === "string" && req.body.trim().length > 0) {
    return JSON.parse(req.body);
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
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

// server/vercel/upscale.ts
async function handler(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, errorMessage: "Kun POST st\xF8ttes" });
    return;
  }
  try {
    const body = await readJsonBody(req);
    const output = await executeServerUpscale({
      imageDataUrl: String(body.imageDataUrl || ""),
      factor: Number(body.factor || 4),
      falKey: body.falKey || (process.env.FAL_KEY?.trim() || "")
    });
    sendJson(res, 200, output);
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      allowClientFallback: true,
      errorMessage: error instanceof Error ? error.message : "Serverfeil under oppskalering"
    });
  }
}
export {
  handler as default
};
