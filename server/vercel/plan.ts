import { executeStudioGraph } from '../../agents/studio-graph/executeStudioGraph';
import { StudioGenerationRequest } from '../../agents/types';
import { translateNorwegianSubjectServer } from '../translate';
import { NodeReq, NodeRes, readJsonBody, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Kun POST støttes' });
    return;
  }

  try {
    const payload = await readJsonBody<StudioGenerationRequest>(req);
    const rawPrompt = String(payload.prompt || '');
    const translatedSubject = await translateNorwegianSubjectServer(rawPrompt);

    const result = executeStudioGraph(
      {
        prompt: rawPrompt,
        negativePrompt: payload.negativePrompt ? String(payload.negativePrompt) : '',
        genre: payload.genre || 'photorealism',
        qualityTier: payload.qualityTier || 'free',
        aspectRatio: payload.aspectRatio || '16:9',
        lens: payload.lens || 'auto',
        lighting: payload.lighting || 'auto',
        magicPrompt: payload.magicPrompt ?? true,
        seed: payload.seed ?? null,
        creativity: Number(payload.creativity || 4.5),
        batchCount: Number(payload.batchCount || 1),
        preferredProvider: payload.preferredProvider || 'builtin_free',
        specialistModel: payload.specialistModel || 'auto',
        hasReferenceImage: Boolean(payload.hasReferenceImage || payload.referenceImageDataUrl),
      },
      translatedSubject
    );

    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, 400, {
      error: error instanceof Error ? error.message : 'Kunne ikke kjøre Agent Graph',
    });
  }
}
