import { planStudioRequest, type PlanRequestPayload } from '../planStudio';
import { NodeReq, NodeRes, readJsonBody, rejectPost, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Kun POST støttes' });
    return;
  }
  if (await rejectPost(req, res)) return;

  try {
    sendJson(res, 200, await planStudioRequest(req.headers, await readJsonBody<PlanRequestPayload>(req)));
  } catch (error) {
    sendJson(res, 400, {
      error: error instanceof Error ? error.message : 'Kunne ikke kjøre Agent Graph',
    });
  }
}
