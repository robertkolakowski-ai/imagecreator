import { checkResult, type ResultCheckInput } from '../checkResult';
import { type NodeReq, type NodeRes, readJsonBody, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false });
    return;
  }
  try {
    sendJson(res, 200, await checkResult(req.headers, await readJsonBody<ResultCheckInput>(req)));
  } catch {
    sendJson(res, 200, { ok: false });
  }
}
