import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { friendlyGenerationError } from '../src/components/errorMessages';
import {
  StudioApiError,
  apiErrorFromException,
  apiErrorFromResponse,
  codeFromStatus,
  isFinalApiError,
  parseRetryAfter,
} from '../src/services/studioApiError';
import { isInteriorItem } from '../src/services/interiorItem';
import type { StudioImageItem } from '../src/types/studio';

const res = (status: number, headers: Record<string, string> = {}) => ({
  status,
  headers: { get: (n: string) => headers[n] ?? headers[n.toLowerCase()] ?? null },
});

describe('StudioApiError parsing', () => {
  it('429 med Retry-After og serverens melding', () => {
    const e = apiErrorFromResponse(
      res(429, { 'Retry-After': '12' }),
      { ok: false, errorMessage: 'For mange forespørsler' },
      '/api/generate'
    );
    assert.ok(e instanceof StudioApiError);
    assert.equal(e.status, 429);
    assert.equal(e.code, 'rate_limited');
    assert.equal(e.retryAfterSeconds, 12);
    assert.equal(e.errorMessage, 'For mange forespørsler');
    assert.equal(e.message, 'For mange forespørsler');
    assert.ok(isFinalApiError(e));
  });

  it('mapper statuskoder til feilkoder', () => {
    assert.equal(codeFromStatus(400), 'validation');
    assert.equal(codeFromStatus(401), 'unauthorized');
    assert.equal(codeFromStatus(403), 'unauthorized');
    assert.equal(codeFromStatus(402), 'budget_exceeded');
    assert.equal(codeFromStatus(504), 'timeout');
    assert.equal(codeFromStatus(503), 'provider_unavailable');
    assert.equal(codeFromStatus(500), 'unknown');
    assert.equal(codeFromStatus(200, 'Dagens budsjett er brukt opp'), 'budget_exceeded');
    // Valideringsfeil som nevner "budsjett" er fortsatt validering
    assert.equal(codeFromStatus(400, 'Ugyldig budsjett-felt'), 'validation');
  });

  it('budsjettkode i body vinner over status', () => {
    const e = apiErrorFromResponse(res(200), {
      ok: false,
      code: 'budget_exceeded',
      errorMessage: 'x',
    });
    assert.equal(e.code, 'budget_exceeded');
  });

  it('parser Retry-After som sekunder og HTTP-dato', () => {
    assert.equal(parseRetryAfter('7'), 7);
    assert.equal(parseRetryAfter('0'), 1);
    assert.equal(parseRetryAfter(null), undefined);
    assert.equal(parseRetryAfter('tull'), undefined);
    const now = Date.parse('2026-01-01T00:00:00Z');
    assert.equal(parseRetryAfter('Thu, 01 Jan 2026 00:00:30 GMT', now), 30);
  });

  it('nettverksfeil og tidsavbrudd', () => {
    assert.equal(apiErrorFromException(new TypeError('Failed to fetch')).code, 'network');
    const abort = new Error('x');
    abort.name = 'AbortError';
    assert.equal(apiErrorFromException(abort).code, 'timeout');
  });

  it('kun endelige koder stopper nettleser-fallback', () => {
    for (const code of ['rate_limited', 'unauthorized', 'budget_exceeded', 'validation'] as const) {
      assert.ok(isFinalApiError(new StudioApiError({ status: 0, code })), code);
    }
    for (const code of ['network', 'timeout', 'provider_unavailable', 'unknown'] as const) {
      assert.ok(!isFinalApiError(new StudioApiError({ status: 0, code })), code);
    }
    assert.ok(!isFinalApiError(new Error('x')));
  });
});

describe('friendlyGenerationError', () => {
  const err = (
    code: StudioApiError['code'],
    extra: Partial<ConstructorParameters<typeof StudioApiError>[0]> = {}
  ) => friendlyGenerationError(new StudioApiError({ status: 0, code, ...extra }));

  it('rate_limited med og uten Retry-After', () => {
    assert.match(err('rate_limited', { retryAfterSeconds: 7 }).message, /prøv igjen om 7 sekunder/);
    assert.match(err('rate_limited', { retryAfterSeconds: 1 }).message, /om 1 sekund\./);
    assert.match(err('rate_limited').message, /For mange forespørsler/);
  });

  it('unauthorized, network, timeout, provider_unavailable', () => {
    assert.match(err('unauthorized').message, /Ingen tilgang/);
    assert.match(err('network').message, /Får ikke kontakt med serveren/);
    assert.match(err('timeout').message, /tidsavbrudd/);
    assert.match(err('provider_unavailable').message, /overbelastet/);
  });

  it('budget_exceeded og validation viser serverens melding', () => {
    assert.equal(
      err('budget_exceeded', { errorMessage: 'Budsjettet er brukt opp.' }).message,
      'Budsjettet er brukt opp.'
    );
    assert.equal(
      err('validation', { errorMessage: 'Prompt er for lang.' }).message,
      'Prompt er for lang.'
    );
    assert.match(err('validation').message, /ugyldig/);
  });

  it('unknown faller tilbake til tekst, eller generisk melding', () => {
    assert.match(err('unknown', { errorMessage: 'Failed to fetch' }).message, /Får ikke kontakt/);
    assert.match(err('unknown', { status: 500 }).message, /Ukjent feil/);
  });

  it('beholder serverens tekniske melding som detalj', () => {
    assert.equal(err('rate_limited', { errorMessage: 'slow down' }).detail, 'slow down');
  });

  it('tekstreserve for vanlige Error og strenger', () => {
    assert.match(
      friendlyGenerationError(new Error('HTTP 429 Too Many Requests')).message,
      /For mange forespørsler/
    );
    assert.match(friendlyGenerationError('Failed to fetch').message, /Får ikke kontakt/);
    assert.match(friendlyGenerationError(new Error('Request timed out')).message, /tidsavbrudd/);
    assert.match(friendlyGenerationError('invalid api key').message, /Ingen tilgang/);
    assert.match(friendlyGenerationError('ZeroGPU queue full').message, /overbelastet/);
    assert.match(friendlyGenerationError('Internal Server Error 500').message, /serverfeil/);
    assert.equal(friendlyGenerationError('Noe helt annet').message, 'Noe helt annet');
    assert.match(friendlyGenerationError(undefined).message, /Ukjent feil/);
  });
});

describe('isInteriorItem', () => {
  const base = { genre: 'architecture', promptNo: 'Et bilde', masterPrompt: '' } as StudioImageItem;
  it('bruker flagget når det finnes', () => {
    assert.equal(
      isInteriorItem({ ...base, isInterior: true, genre: 'photorealism' } as StudioImageItem),
      true
    );
    assert.equal(
      isInteriorItem({ ...base, isInterior: false, promptNo: 'Moderne stue' } as StudioImageItem),
      false
    );
  });
  it('bruker tekstheuristikk som reserve for eldre bilder', () => {
    assert.equal(
      isInteriorItem({ ...base, promptNo: 'Lys stue med sofa' } as StudioImageItem),
      true
    );
    assert.equal(isInteriorItem({ ...base, promptNo: 'Fasade i Oslo' } as StudioImageItem), false);
    assert.equal(
      isInteriorItem({ ...base, genre: 'photorealism', promptNo: 'stue' } as StudioImageItem),
      false
    );
  });
});

describe('serverens code-felt', () => {
  it('har forrang over statuskode og tekst', () => {
    const e = apiErrorFromResponse(res(400), {
      ok: false,
      code: 'rate_limited',
      errorMessage: 'x',
    });
    assert.equal(e.code, 'rate_limited');
    assert.equal(
      apiErrorFromResponse(res(429), { ok: false, code: 'validation' }).code,
      'validation'
    );
    assert.equal(
      apiErrorFromResponse(res(429), { ok: false, code: 'ukjent' }).code,
      'rate_limited'
    );
    assert.equal(
      apiErrorFromResponse(res(200), { ok: false, code: 'budget_exceeded' }).code,
      'budget_exceeded'
    );
  });
});
