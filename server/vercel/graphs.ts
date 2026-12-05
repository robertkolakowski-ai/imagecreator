import { APP_BUILDER_BLUEPRINT } from '../../agents/builder-graph/blueprint';
import { STUDIO_RUNTIME_BLUEPRINT } from '../../agents/studio-graph/executeStudioGraph';
import { NodeReq, NodeRes, sendJson } from './httpUtil';

export default async function handler(_req: NodeReq, res: NodeRes) {
  sendJson(res, 200, {
    builderGraph: APP_BUILDER_BLUEPRINT,
    runtimeGraph: STUDIO_RUNTIME_BLUEPRINT,
  });
}
