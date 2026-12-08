import {
  executeServerUpscale,
  ServerUpscaleInput,
} from '../upscale';
import { NodeReq, NodeRes, readJsonBody, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, errorMessage: 'Kun POST støttes' });
    return;
  }

  try {
    const body = await readJsonBody<ServerUpscaleInput>(req);

    const output = await executeServerUpscale({
      imageDataUrl: String(body.imageDataUrl || ''),
      factor: Number(body.factor || 4),
      falKey: body.falKey || (process.env.FAL_KEY?.trim() || ''),
    });

    sendJson(res, 200, output);
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      allowClientFallback: true,
      errorMessage:
        error instanceof Error ? error.message : 'Serverfeil under oppskalering',
    });
  }
}
