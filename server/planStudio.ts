import type { IncomingHttpHeaders } from 'http';
import { executeStudioGraph } from '../agents/studio-graph/executeStudioGraph';
import { readEarlierChanges } from '../agents/studio-graph/earlierChanges';
import { isImageModelId } from '../agents/studio-graph/imageModels';
import type { StudioGenerationRequest, StudioGraphExecutionResult } from '../agents/types';
import { runWithAccountKeys, withAccountKeys } from './accountKeys';
import { mayUseServerKeys } from './auth';
import { askFalLanguageModel, LANGUAGE_MODEL_RESERVE_ORE } from './falLanguageModel';
import { type AskLanguageModel, interpretStudioInstructionServer } from './intentInterpreter';
import { generatePriceOre } from './jobPrices';

export type PlanRequestPayload = StudioGenerationRequest & {
  accessPin?: string;
  apiKeys?: {
    falKey?: string;
    openaiKey?: string;
    geminiKey?: string;
    togetherKey?: string;
    hfToken?: string;
  };
};

/** Tolker teksten og lager planen for ett bilde. Brukes både av Vercel og av den lokale serveren. */
export async function planStudioRequest(
  headers: IncomingHttpHeaders,
  body: Partial<PlanRequestPayload>
): Promise<StudioGraphExecutionResult> {
  const { falKey: sentFalKey, ...otherKeys } = body.apiKeys ?? {};
  const payload = await withAccountKeys(headers, { ...body, apiKeys: otherKeys as PlanRequestPayload['apiKeys'] });

  const useServerKeys = await mayUseServerKeys(headers, body.accessPin);

  // Gratis bilder skal være helt gratis. Derfor tolker fal.ai bare teksten når bildet uansett betales der.
  const falKey =
    sentFalKey?.trim() || (useServerKeys ? process.env.FAL_KEY?.trim() : '') || '';
  const isPaidImage = generatePriceOre({ imageModel: body.imageModel, qualityTier: body.qualityTier }) > 0;
  const askLanguageModel: AskLanguageModel | undefined =
    falKey && isPaidImage
      ? (systemPrompt, prompt) =>
          runWithAccountKeys(headers, { falKey }, LANGUAGE_MODEL_RESERVE_ORE, (ready) => {
            if (!ready.falKey) throw new Error('Mangler nøkkel');
            return askFalLanguageModel(ready.falKey, systemPrompt, prompt);
          })
      : undefined;

  const rawPrompt = String(payload.prompt || '');
  const priorityNote = payload.userPriorityInstruction ? String(payload.userPriorityInstruction) : '';
  const isImageEdit = Boolean(
    payload.hasReferenceImage ||
      payload.referenceImageDataUrl ||
      payload.specialistModel === 'flux_kontext_edit'
  );

  const previousInstructions = isImageEdit ? readEarlierChanges(payload.previousInstructions) : [];

  const parsedIntent = await interpretStudioInstructionServer({
    rawPrompt,
    userPriorityInstruction: priorityNote,
    isImageEdit,
    previousInstructions,
    genre: payload.genre || 'photorealism',
    apiKeys: payload.apiKeys,
    askLanguageModel,
  }, useServerKeys);

  return executeStudioGraph(
    {
      prompt: rawPrompt,
      userPriorityInstruction: priorityNote,
      previousInstructions,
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
}
