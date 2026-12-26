import { withAccountKeys } from '../accountKeys';
import { executeStudioGraph } from '../../agents/studio-graph/executeStudioGraph';
import { isImageModelId } from '../../agents/studio-graph/imageModels';
import { StudioGenerationRequest } from '../../agents/types';
import { interpretStudioInstructionServer } from '../intentInterpreter';
import { NodeReq, NodeRes, readJsonBody, sendJson } from './httpUtil';

type PlanRequestPayload = StudioGenerationRequest & {
  accessPin?: string;
  apiKeys?: {
    openaiKey?: string;
    geminiKey?: string;
    togetherKey?: string;
    hfToken?: string;
  };
};

export default async function handler(req: NodeReq, res: NodeRes) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Kun POST støttes' });
    return;
  }

  try {
    const payload = await withAccountKeys(req.headers, await readJsonBody<PlanRequestPayload>(req));
    const rawPrompt = String(payload.prompt || '');
    const priorityNote = payload.userPriorityInstruction
      ? String(payload.userPriorityInstruction)
      : '';
    const isImageEdit = Boolean(
      payload.hasReferenceImage ||
        payload.referenceImageDataUrl ||
        payload.specialistModel === 'flux_kontext_edit'
    );

    const parsedIntent = await interpretStudioInstructionServer({
      rawPrompt,
      userPriorityInstruction: priorityNote,
      isImageEdit,
      genre: payload.genre || 'photorealism',
      accessPin: payload.accessPin,
      apiKeys: payload.apiKeys,
    });

    const result = executeStudioGraph(
      {
        prompt: rawPrompt,
        userPriorityInstruction: priorityNote,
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
        imageModel: isImageModelId(payload.imageModel) ? payload.imageModel : 'auto',
        imageModelVariant: payload.imageModelVariant,
        hasReferenceImage: isImageEdit,
      },
      parsedIntent.englishVisualDirective,
      parsedIntent
    );

    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, 400, {
      error: error instanceof Error ? error.message : 'Kunne ikke kjøre Agent Graph',
    });
  }
}
