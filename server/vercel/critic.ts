import { executeVisionPhotoCritic, VisionCriticInput } from '../studioTools';
import {
  NodeReq,
  NodeRes,
  readJsonBody,
  rejectIfInvalid,
  rejectIfRateLimited,
  sendJson,
} from './httpUtil';
import { validateCriticBody } from '../validation';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false });
    return;
  }

  if (await rejectIfRateLimited(req, res)) return;
  if (rejectIfInvalid(req, res, validateCriticBody)) return;

  try {
    const body = await readJsonBody<VisionCriticInput>(req);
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
