import { publicErrorMessage, runWithAccountKeys } from '../accountKeys';
import { mayUseServerKeys } from '../auth';
import { removeBgPriceOre } from '../jobPrices';
import { executeBackgroundRemoval, RemoveBgInput } from '../studioTools';
import { NodeReq, NodeRes, readJsonBody, rejectPost, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, errorMessage: 'Kun POST støttes' });
    return;
  }
  if (await rejectPost(req, res)) return;
  try {
    const body = await readJsonBody<RemoveBgInput & { accessPin?: string }>(req);
    const useServerKeys = await mayUseServerKeys(req.headers, body.accessPin);
    const out = await runWithAccountKeys(req.headers, {
      imageDataUrl: String(body.imageDataUrl || ''),
      falKey: body.falKey,
      hfToken: body.hfToken,
    }, removeBgPriceOre(), (ready) => executeBackgroundRemoval(ready, useServerKeys));
    sendJson(res, 200, out);
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      allowBrowserFallback: true,
      errorMessage: publicErrorMessage(error, 'Bakgrunnen ble ikke fjernet. Prøv igjen.'),
    });
  }
}
