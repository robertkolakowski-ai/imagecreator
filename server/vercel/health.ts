import { APP_BUILDER_BLUEPRINT } from '../../agents/builder-graph/blueprint';
import { STUDIO_RUNTIME_BLUEPRINT } from '../../agents/studio-graph/executeStudioGraph';
import { describeServerKeys } from '../auth';
import { NodeReq, NodeRes, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  sendJson(res, 200, {
    status: 'ok',
    service: 'ImageCreator Pro Studio',
    studioGraphVersion: STUDIO_RUNTIME_BLUEPRINT.version,
    builderGraphVersion: APP_BUILDER_BLUEPRINT.version,
    agentGraphs: ['app-builder-graph', 'studio-runtime-graph'],
    ...(await describeServerKeys(req.headers)),
    timestamp: new Date().toISOString(),
  });
}
