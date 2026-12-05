import type { IncomingMessage, ServerResponse } from 'http';
import { STUDIO_RUNTIME_BLUEPRINT } from '../agents/studio-graph/executeStudioGraph';
import { APP_BUILDER_BLUEPRINT } from '../agents/builder-graph/blueprint';

type VercelRes = ServerResponse & {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
};

export default function handler(_req: IncomingMessage, res: VercelRes) {
  res.status(200).json({
    status: 'ok',
    platform: 'vercel-serverless',
    service: 'ImageCreator Pro Studio',
    studioGraphVersion: STUDIO_RUNTIME_BLUEPRINT.version,
    builderGraphVersion: APP_BUILDER_BLUEPRINT.version,
    timestamp: new Date().toISOString(),
  });
}
