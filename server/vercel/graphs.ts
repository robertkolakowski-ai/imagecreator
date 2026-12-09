import { INTERIOR_BLUEPRINT, INTERIOR_WORK_PACKAGES } from '../../agents/interior-graph/blueprint';
import { APP_BUILDER_BLUEPRINT } from '../../agents/builder-graph/blueprint';
import { runFilesystemBuilderVerification } from '../../agents/builder-graph/runVerification';
import { STUDIO_RUNTIME_BLUEPRINT } from '../../agents/studio-graph/executeStudioGraph';
import { NodeReq, NodeRes, sendJson } from './httpUtil';

export default async function handler(_req: NodeReq, res: NodeRes) {
  sendJson(res, 200, {
    // Canonical keys
    studioGraph: STUDIO_RUNTIME_BLUEPRINT,
    builderGraph: APP_BUILDER_BLUEPRINT,
    interiorGraph: INTERIOR_BLUEPRINT,
    interiorWorkPackages: INTERIOR_WORK_PACKAGES,
    verification: runFilesystemBuilderVerification(),
    // Backward-compat alias
    runtimeGraph: STUDIO_RUNTIME_BLUEPRINT,
  });
}
