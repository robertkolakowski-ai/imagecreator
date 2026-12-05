// Auto-bundled ESM Serverless Function for Vercel (zero relative .ts imports)

// server/vercel/httpUtil.ts
function sendJson(res, statusCode, payload) {
  const jsonStr = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(jsonStr);
}

// server/vercel/health.ts
async function handler(_req, res) {
  sendJson(res, 200, {
    status: "ok",
    service: "imagecreator-studio-vercel",
    agentGraphs: ["app-builder-graph", "studio-runtime-graph"],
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
