// Auto-bundled ESM Serverless Function for Vercel (zero relative .ts imports)

// server/auth.ts
function isServerPinConfigured() {
  return Boolean(process.env.STUDIO_ACCESS_CODE?.trim());
}
function isRequestPinAuthorized(providedPin) {
  const required = process.env.STUDIO_ACCESS_CODE?.trim();
  if (!required) return true;
  if (!providedPin) return false;
  return providedPin.trim() === required;
}

// server/vercel/httpUtil.ts
function sendJson(res, statusCode, payload) {
  const jsonStr = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(jsonStr);
}

// server/vercel/health.ts
async function handler(req, res) {
  const rawPin = req.headers?.["x-studio-pin"] || req.headers?.["x-studio-access-code"];
  const pinStr = Array.isArray(rawPin) ? rawPin[0] : rawPin;
  const authorized = isRequestPinAuthorized(pinStr);
  sendJson(res, 200, {
    status: "ok",
    service: "imagecreator-studio-vercel",
    agentGraphs: ["app-builder-graph", "studio-runtime-graph"],
    pinProtected: isServerPinConfigured(),
    pinAuthorized: authorized,
    pinValid: authorized,
    serverKeysConfigured: {
      fal: Boolean(process.env.FAL_KEY),
      hf: Boolean(process.env.HF_TOKEN),
      together: Boolean(process.env.TOGETHER_API_KEY),
      openai: Boolean(process.env.OPENAI_API_KEY),
      gemini: Boolean(process.env.GEMINI_API_KEY)
    },
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
}
export {
  handler as default
};
