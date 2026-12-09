import { APP_BUILDER_BLUEPRINT } from '../../agents/builder-graph/blueprint';
import { STUDIO_RUNTIME_BLUEPRINT } from '../../agents/studio-graph/executeStudioGraph';
import {
  areServerKeysVisible,
  getPublicServerKeyConfig,
  isRequestPinAuthorized,
  isServerPinConfigured,
} from '../auth';
import { getServerBudgetStatus } from '../budget';
import { checkPinAttemptOnlyAsync, getClientIp } from '../rateLimit';
import { NodeReq, NodeRes, sendJson } from './httpUtil';

export default async function handler(req: NodeReq, res: NodeRes) {
  const rawPin =
    req.headers?.['x-studio-pin'] || req.headers?.['x-studio-access-code'];
  const pinStr = Array.isArray(rawPin) ? rawPin[0] : rawPin;
  const limited = await checkPinAttemptOnlyAsync(
    getClientIp(req.headers, req.socket?.remoteAddress),
    pinStr
  );
  if (limited.ok === false) {
    res.setHeader('Retry-After', String(limited.retryAfterSec));
    sendJson(res, 429, { ok: false, errorMessage: limited.errorMessage });
    return;
  }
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
    serverKeysConfigured: getPublicServerKeyConfig(pinStr),
    serverKeysVisible: areServerKeysVisible(pinStr),
    // Dagsbudsjett for serverens betalte nøkler (limitNok 0 = avskrudd). Kun for PIN-godkjente klienter.
    ...(authorized ? { serverBudget: await getServerBudgetStatus() } : {}),
    timestamp: new Date().toISOString(),
  });
}
