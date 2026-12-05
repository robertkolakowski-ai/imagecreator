import type { IncomingMessage, ServerResponse } from 'http';
import {
  executeServerImageSynthesis,
  ServerGenerateInput,
} from '../server/providers';

type VercelReq = IncomingMessage & { body?: unknown; method?: string };
type VercelRes = ServerResponse & {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
};

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, errorMessage: 'Kun POST støttes' });
    return;
  }

  try {
    const body = (typeof req.body === 'string'
      ? JSON.parse(req.body)
      : req.body || {}) as Partial<ServerGenerateInput>;

    const output = await executeServerImageSynthesis({
      masterPrompt: String(body.masterPrompt || ''),
      negativePrompt: String(body.negativePrompt || ''),
      width: Number(body.width || 1024),
      height: Number(body.height || 1024),
      seed: Number(body.seed || 123456),
      qualityTier: body.qualityTier || 'free',
      activeProvider: body.activeProvider,
      apiKeys: body.apiKeys || {},
    });

    res.status(200).json(output);
  } catch (error) {
    res.status(500).json({
      ok: false,
      attempts: [],
      errorMessage:
        error instanceof Error ? error.message : 'Serverfeil på Vercel under bildegenerering',
    });
  }
}
