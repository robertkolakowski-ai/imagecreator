import assert from 'node:assert/strict';
import test from 'node:test';
import { buildInteriorPrompt } from '../src/services/interiorBrief';

test('interior brief preserves user requirements and omits empty optional fields', () => {
  const prompt = buildInteriorPrompt({room:'Stue', style:'Japandi', wishes:'Lysere vegger', keep:'Sofa', colors:'eik', budget:'20 000 kr', dimensions:'', intensity:'Moderat fornyelse', concept:'Familievennlig'});
  for (const text of ['Stue', 'Japandi', 'Lysere vegger', 'Sofa', 'eik', '20 000 kr', 'Familievennlig']) assert.ok(prompt.includes(text));
  assert.ok(!prompt.includes('Oppgitte mål'));
});
