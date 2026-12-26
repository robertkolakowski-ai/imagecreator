import { withAccountKeys } from '../accountKeys';
import { executeImageToVideo, VideoGenerateInput } from '../studioTools';
import { NodeReq, NodeRes, readJsonBody, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, errorMessage: 'Kun POST støttes' });
    return;
  }
  try {
    const body = await withAccountKeys(req.headers, await readJsonBody<VideoGenerateInput>(req));
    const out = await executeImageToVideo({
      imageDataUrl: String(body.imageDataUrl || ''),
      motionPrompt: String(body.motionPrompt || ''),
      engine: body.engine || 'cinema_free',
      falKey: body.falKey,
      hfToken: body.hfToken,
      accessPin: body.accessPin,
    });
    sendJson(res, 200, out);
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      allowBrowserFallback: true,
      translatedMotionPrompt: 'subtle cinematic camera movement',
      errorMessage:
        error instanceof Error ? error.message : 'Feil under videogenerering',
    });
  }
}
