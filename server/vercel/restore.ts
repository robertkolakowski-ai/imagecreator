import { publicErrorMessage, runWithAccountKeys } from '../accountKeys';
import { mayUseServerKeys } from '../auth';
import { restorePriceOre } from '../jobPrices';
import { executePhotoRestore, type PhotoRestoreInput } from '../photoRestore';
import { type NodeReq, type NodeRes, readJsonBody, rejectPost, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, errorMessage: 'Kun POST støttes' });
    return;
  }
  if (await rejectPost(req, res)) return;
  try {
    const body = await readJsonBody<PhotoRestoreInput & { accessPin?: string }>(req);
    const useServerKeys = await mayUseServerKeys(req.headers, body.accessPin);
    sendJson(res, 200, await runWithAccountKeys(req.headers, body as PhotoRestoreInput, restorePriceOre(body), (ready) => executePhotoRestore(ready, useServerKeys)));
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      errorMessage: publicErrorMessage(error, 'Bildet ble ikke reparert. Prøv igjen.'),
    });
  }
}
