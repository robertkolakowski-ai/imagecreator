import { executeBackgroundRemoval, RemoveBgInput } from '../studioTools';
import {
  NodeReq,
  NodeRes,
  readJsonBody,
  rejectIfInvalid,
  rejectIfRateLimited,
  sendJson,
} from './httpUtil';
import { validateRemoveBgBody } from '../validation';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, errorMessage: 'Kun POST støttes' });
    return;
  }

  if (await rejectIfRateLimited(req, res)) return;
  if (rejectIfInvalid(req, res, validateRemoveBgBody)) return;

  try {
    const body = await readJsonBody<RemoveBgInput>(req);
    const out = await executeBackgroundRemoval({
      imageDataUrl: String(body.imageDataUrl || ''),
      falKey: body.falKey,
      hfToken: body.hfToken,
      accessPin: body.accessPin,
    });
    sendJson(res, 200, out);
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      allowBrowserFallback: true,
      errorMessage: error instanceof Error ? error.message : 'Feil under bakgrunnsfjerning',
    });
  }
}
