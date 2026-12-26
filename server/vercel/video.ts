import { KeyError, runWithAccountKeys } from '../accountKeys';
import { videoPriceOre } from '../jobPrices';
import { executeImageToVideo, VideoGenerateInput } from '../studioTools';
import { NodeReq, NodeRes, readJsonBody, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, errorMessage: 'Kun POST støttes' });
    return;
  }
  try {
    const body = await readJsonBody<VideoGenerateInput>(req);
    const out = await runWithAccountKeys(req.headers, {
      imageDataUrl: String(body.imageDataUrl || ''),
      motionPrompt: String(body.motionPrompt || ''),
      engine: body.engine || 'cinema_free',
      falKey: body.falKey,
      hfToken: body.hfToken,
      accessPin: body.accessPin,
    }, videoPriceOre(body), executeImageToVideo);
    sendJson(res, 200, out);
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      allowBrowserFallback: true,
      translatedMotionPrompt: 'subtle cinematic camera movement',
      keyProblem: error instanceof KeyError,
      errorMessage:
        error instanceof Error ? error.message : 'Feil under videogenerering',
    });
  }
}
