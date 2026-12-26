import { withAccountKeys } from '../accountKeys';
import { executeVisionPhotoCritic, VisionCriticInput } from '../studioTools';
import { NodeReq, NodeRes, readJsonBody, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false });
    return;
  }
  try {
    const body = await withAccountKeys(req.headers, await readJsonBody<VisionCriticInput>(req));
    const out = await executeVisionPhotoCritic({
      imageDataUrl: String(body.imageDataUrl || ''),
      originalPrompt: String(body.originalPrompt || ''),
      genre: String(body.genre || 'photorealism'),
      geminiKey: body.geminiKey,
      openaiKey: body.openaiKey,
      accessPin: body.accessPin,
    });
    sendJson(res, 200, out);
  } catch {
    sendJson(res, 200, { ok: false, usedVisionLlm: false });
  }
}
