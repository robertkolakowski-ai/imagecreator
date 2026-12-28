import { KeyError, publicErrorMessage, runWithAccountKeys } from '../accountKeys';
import { mayUseServerKeys } from '../auth';
import { videoPriceOre } from '../jobPrices';
import { executeImageToVideo, VideoGenerateInput } from '../studioTools';
import { NodeReq, NodeRes, readJsonBody, rejectPost, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, errorMessage: 'Kun POST støttes' });
    return;
  }
  if (await rejectPost(req, res)) return;
  try {
    const body = await readJsonBody<VideoGenerateInput & { accessPin?: string }>(req);
    const useServerKeys = await mayUseServerKeys(req.headers, body.accessPin);
    const out = await runWithAccountKeys(req.headers, {
      imageDataUrl: String(body.imageDataUrl || ''),
      motionPrompt: String(body.motionPrompt || ''),
      engine: body.engine || 'cinema_free',
      falKey: body.falKey,
      hfToken: body.hfToken,
    }, videoPriceOre(body), (ready) => executeImageToVideo(ready, useServerKeys));
    sendJson(res, 200, out);
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      allowBrowserFallback: true,
      translatedMotionPrompt: 'subtle cinematic camera movement',
      keyProblem: error instanceof KeyError,
      errorMessage: publicErrorMessage(error, 'Videoen ble ikke laget. Prøv igjen.'),
    });
  }
}
