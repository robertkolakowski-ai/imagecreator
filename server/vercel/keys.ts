import { handleAccountKeys } from '../accountKeys';
import { type NodeReq, type NodeRes, readJsonBody, rejectPost, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method === 'POST' && (await rejectPost(req, res))) return;
  try {
    const body = req.method === 'POST' ? await readJsonBody<{ keys: Record<string, unknown> }>(req) : {};
    const reply = await handleAccountKeys(req.method, req.headers, body);
    sendJson(res, reply.status, reply.body);
  } catch {
    sendJson(res, 400, { ok: false, errorMessage: 'Ugyldig forespørsel' });
  }
}
