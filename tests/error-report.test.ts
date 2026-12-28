import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scrubError } from '../src/services/errorReport';

test('feilteksten tar ikke med nettadresser, bilder eller nøkler', () => {
  const key = 'hf_abcdefghijklmnopqrstuvwxyz123456';
  const out = scrubError(`Feil: https://fal.run/x?key=1 med ${key} og data:image/png;base64,AAAA`);
  assert.equal(out, 'Feil: [adresse] med [kode] og [adresse]');
  assert.equal(scrubError('TypeError: Failed to fetch'), 'TypeError: Failed to fetch');
});
