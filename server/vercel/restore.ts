import { withAccountKeys } from '../accountKeys';
import { executePhotoRestore, type PhotoRestoreInput } from '../photoRestore';
import { type NodeReq, type NodeRes, readJsonBody, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, errorMessage: 'Kun POST støttes' });
    return;
  }
  try {
    const body = await withAccountKeys(req.headers, await readJsonBody<PhotoRestoreInput>(req));
    sendJson(res, 200, await executePhotoRestore(body as PhotoRestoreInput));
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      errorMessage: error instanceof Error ? error.message : 'Bildet ble ikke reparert. Prøv igjen.',
    });
  }
}
