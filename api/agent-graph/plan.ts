import type { IncomingMessage, ServerResponse } from 'http';
import { executeStudioGraph } from '../../agents/studio-graph/executeStudioGraph';
import { StudioGenerationRequest } from '../../agents/types';
import { translateNorwegianSubjectServer } from '../../server/translate';

type VercelReq = IncomingMessage & { body?: unknown; method?: string };
type VercelRes = ServerResponse & {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
};

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Kun POST støttes' });
    return;
  }

  try {
    const payload = (typeof req.body === 'string'
      ? JSON.parse(req.body)
      : req.body || {}) as Partial<StudioGenerationRequest>;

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
        hasReferenceImage: Boolean(payload.hasReferenceImage),
      },
      translatedSubject
    );

    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({
      error: error instanceof Error ? error.message : 'Kunne ikke kjøre Agent Graph',
    });
  }
}
