import { executeServerImageSynthesis, ServerGenerateInput } from '../providers';
import {
  NodeReq,
  NodeRes,
  readJsonBody,
  rejectIfInvalid,
  rejectIfRateLimited,
  sendJson,
} from './httpUtil';
import { validateGenerateBody } from '../validation';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, errorMessage: 'Kun POST støttes' });
    return;
  }

  if (await rejectIfRateLimited(req, res)) return;
  if (rejectIfInvalid(req, res, validateGenerateBody)) return;

  try {
    const body = await readJsonBody<ServerGenerateInput>(req);

    const output = await executeServerImageSynthesis({
      masterPrompt: String(body.masterPrompt || ''),
      negativePrompt: String(body.negativePrompt || ''),
      width: Number(body.width || 1024),
      height: Number(body.height || 1024),
      seed: Number(body.seed || 123456),
      qualityTier: body.qualityTier || 'free',
      selectedModelId: body.selectedModelId,
      referenceImageDataUrl: body.referenceImageDataUrl || null,
      activeProvider: body.activeProvider,
      accessPin: body.accessPin,
      apiKeys: body.apiKeys || {},
    });

    sendJson(res, 200, output);
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      allowBrowserFallback: true,
      attempts: [],
      actualCostNok: 0,
      actualCostOre: 0,
      errorMessage: error instanceof Error ? error.message : 'Serverfeil under bildegenerering',
    });
  }
}
