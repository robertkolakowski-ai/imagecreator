import { detectPromptLanguage, enrichNorwegianLandmarks } from '@agents/studio-graph/dictionary';
import { executeStudioGraph } from '@agents/studio-graph/executeStudioGraph';
import { parseSemanticStudioIntent } from '@agents/studio-graph/intentParser';
import { StudioGenerationRequest, StudioGraphExecutionResult } from '@agents/types';
import { ProviderApiKeys } from '../../types/studio';
import {
  StudioApiError,
  apiErrorFromResponse,
  isFinalApiError,
  safeParseJson,
} from '../studioApiError';

async function translateBrowserFallback(rawPrompt: string): Promise<string | undefined> {
  const cleaned = rawPrompt
    .trim()
    .replace(
      /^(kan\s+du\s+)?(vær\s+så\s+snill\s+og\s+)?(lage?|generere?|tegne?|vise?|skape?|male?|ta)(\s+meg)?(\s+(et|en|ei))?(\s+(flott|fint|kult|nydelig|realistisk|fotorealistisk|skarpt))?(\s+(bilde|foto|fotografi|illustrasjon|maleri|portrett|design))?\s+(av|med|fra|over)\s+/iu,
      ''
    )
    .trim();
  if (!cleaned || detectPromptLanguage(cleaned) === 'en') {
    return cleaned ? enrichNorwegianLandmarks(cleaned, rawPrompt) : undefined;
  }
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=no&tl=en&dt=t&q=${encodeURIComponent(
      cleaned
    )}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = (await res.json()) as unknown[];
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const joined = (data[0] as unknown[])
          .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
          .join('')
          .trim();
        if (joined.length > 1) {
          return enrichNorwegianLandmarks(joined, rawPrompt);
        }
      }
    }
  } catch {
    // Bruk lokalt leksikon
  }
  return undefined;
}

export async function planWithAgentGraph(
  request: StudioGenerationRequest,
  apiKeys?: ProviderApiKeys
): Promise<StudioGraphExecutionResult> {
  const lightReq: StudioGenerationRequest = {
    ...request,
    hasReferenceImage: Boolean(request.hasReferenceImage || request.referenceImageDataUrl),
    referenceImageDataUrl: undefined,
  };
  let planFinalError: StudioApiError | null = null;
  try {
    const res = await fetch('/api/agent-graph/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...lightReq,
        accessPin: apiKeys?.accessPin,
        apiKeys: apiKeys
          ? {
              openaiKey: apiKeys.openaiKey,
              geminiKey: apiKeys.geminiKey,
              togetherKey: apiKeys.togetherKey,
              hfToken: apiKeys.hfToken,
            }
          : undefined,
      }),
    });
    if (res.ok) {
      const text = await res.text();
      return JSON.parse(text) as StudioGraphExecutionResult;
    }
    const apiErr = apiErrorFromResponse(
      res,
      safeParseJson(await res.text()),
      '/api/agent-graph/plan'
    );
    if (isFinalApiError(apiErr)) planFinalError = apiErr;
  } catch {
    // Fallback til lokal semantisk tolk + nettleser-oversettelse
  }
  if (planFinalError) throw planFinalError;
  const combinedNo = [lightReq.userPriorityInstruction || '', lightReq.prompt]
    .filter(Boolean)
    .join(', ');
  const browserTranslated = await translateBrowserFallback(combinedNo);
  const localIntent = parseSemanticStudioIntent(
    lightReq.prompt,
    lightReq.userPriorityInstruction || '',
    browserTranslated
  );
  return executeStudioGraph(lightReq, localIntent.englishVisualDirective, localIntent);
}
