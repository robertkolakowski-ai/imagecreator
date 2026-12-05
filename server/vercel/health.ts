import { NodeReq, NodeRes, sendJson } from './httpUtil';

export default async function handler(_req: NodeReq, res: NodeRes) {
  sendJson(res, 200, {
    status: 'ok',
    service: 'imagecreator-studio-vercel',
    agentGraphs: ['app-builder-graph', 'studio-runtime-graph'],
    serverKeysConfigured: {
      fal: Boolean(process.env.FAL_KEY),
      hf: Boolean(process.env.HF_TOKEN),
      together: Boolean(process.env.TOGETHER_API_KEY),
      openai: Boolean(process.env.OPENAI_API_KEY),
      gemini: Boolean(process.env.GEMINI_API_KEY),
    },
    timestamp: new Date().toISOString(),
  });
}
