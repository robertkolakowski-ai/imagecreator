import { withAccountKeys } from '../accountKeys';
import { mayUseServerKeys } from '../auth';
import { executeVisionPhotoCritic, VisionCriticInput } from '../studioTools';
import { NodeReq, NodeRes, readJsonBody, rejectPost, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false });
    return;
  }
  if (await rejectPost(req, res)) return;
  try {
    const body = await withAccountKeys(req.headers, await readJsonBody<VisionCriticInput & { accessPin?: string }>(req));
    const out = await executeVisionPhotoCritic({
      imageDataUrl: String(body.imageDataUrl || ''),
      originalPrompt: String(body.originalPrompt || ''),
      genre: String(body.genre || 'photorealism'),
      geminiKey: body.geminiKey,
      openaiKey: body.openaiKey,
    }, await mayUseServerKeys(req.headers, body.accessPin));
    sendJson(res, 200, out);
  } catch {
    sendJson(res, 200, { ok: false, usedVisionLlm: false });
  }
}
