import type { IncomingMessage, ServerResponse } from 'http';
import { STUDIO_RUNTIME_BLUEPRINT } from '../agents/studio-graph/executeStudioGraph';
import {
  APP_BUILDER_BLUEPRINT,
  createStaticVerificationReport,
} from '../agents/builder-graph/blueprint';

type VercelRes = ServerResponse & {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
};

export default function handler(_req: IncomingMessage, res: VercelRes) {
  res.status(200).json({
    studioGraph: STUDIO_RUNTIME_BLUEPRINT,
    builderGraph: APP_BUILDER_BLUEPRINT,
    verification: createStaticVerificationReport(),
  });
}
