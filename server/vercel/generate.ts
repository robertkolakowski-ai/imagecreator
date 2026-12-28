import { KeyError, publicErrorMessage, runWithAccountKeys } from '../accountKeys';
import { mayUseServerKeys } from '../auth';
import { generatePriceOre } from '../jobPrices';
import {
  executeServerImageSynthesis,
  ServerGenerateInput,
} from '../providers';
import { NodeReq, NodeRes, readJsonBody, rejectPost, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, errorMessage: 'Kun POST støttes' });
    return;
  }
  if (await rejectPost(req, res)) return;

  try {
    const body = await readJsonBody<ServerGenerateInput & { accessPin?: string }>(req);
    const useServerKeys = await mayUseServerKeys(req.headers, body.accessPin);

    const output = await runWithAccountKeys(req.headers, {
      masterPrompt: String(body.masterPrompt || ''),
      negativePrompt: String(body.negativePrompt || ''),
      width: Number(body.width || 1024),
      height: Number(body.height || 1024),
      seed: Number(body.seed || 123456),
      qualityTier: body.qualityTier || 'free',
      selectedModelId: body.selectedModelId,
      imageModel: body.imageModel,
      catalogModel: body.catalogModel,
      aspectRatio: body.aspectRatio,
      referenceImageDataUrl: body.referenceImageDataUrl || null,
      activeProvider: body.activeProvider,
      apiKeys: body.apiKeys || {},
    }, generatePriceOre(body), (ready) => executeServerImageSynthesis(ready, useServerKeys));

    sendJson(res, 200, output);
  } catch (error) {
    sendJson(res, 200, {
      ok: false,
      allowBrowserFallback: true,
      attempts: [],
      actualCostNok: 0,
      actualCostOre: 0,
      keyProblem: error instanceof KeyError,
      errorMessage: publicErrorMessage(error, 'Bildet ble ikke laget. Prøv igjen.'),
    });
  }
}
