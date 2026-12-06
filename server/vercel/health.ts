import { isRequestPinAuthorized, isServerPinConfigured } from '../auth';
import { NodeReq, NodeRes, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  const rawPin =
    req.headers?.['x-studio-pin'] || req.headers?.['x-studio-access-code'];
  const pinStr = Array.isArray(rawPin) ? rawPin[0] : rawPin;
  const authorized = isRequestPinAuthorized(pinStr);

  sendJson(res, 200, {
    status: 'ok',
    service: 'imagecreator-studio-vercel',
    agentGraphs: ['app-builder-graph', 'studio-runtime-graph'],
    pinProtected: isServerPinConfigured(),
    pinAuthorized: authorized,
    pinValid: authorized,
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
