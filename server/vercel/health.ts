import { APP_BUILDER_BLUEPRINT } from '../../agents/builder-graph/blueprint';
import { STUDIO_RUNTIME_BLUEPRINT } from '../../agents/studio-graph/executeStudioGraph';
import {
  getPublicServerKeyConfig,
  isRequestPinAuthorized,
  isServerPinConfigured,
} from '../auth';
import { NodeReq, NodeRes, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  const rawPin =
    req.headers?.['x-studio-pin'] || req.headers?.['x-studio-access-code'];
  const pinStr = Array.isArray(rawPin) ? rawPin[0] : rawPin;
  const authorized = isRequestPinAuthorized(pinStr);
  const pinProtected = isServerPinConfigured();

  sendJson(res, 200, {
    status: 'ok',
    service: 'ImageCreator Pro Studio',
    studioGraphVersion: STUDIO_RUNTIME_BLUEPRINT.version,
    builderGraphVersion: APP_BUILDER_BLUEPRINT.version,
    agentGraphs: ['app-builder-graph', 'studio-runtime-graph'],
    pinProtected,
    pinAuthorized: authorized,
    // Backward-compat alias (older frontend builds looked for pinValid)
    pinValid: authorized,
    serverKeysConfigured: getPublicServerKeyConfig(authorized),
    serverKeysVisible: !pinProtected || authorized,
    timestamp: new Date().toISOString(),
  });
}
