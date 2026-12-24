import assert from 'node:assert/strict';
import test from 'node:test';
import { buildInteriorPrompt, isInteriorPrompt } from '../src/services/interiorBrief';

test('interior brief preserves user requirements and omits empty optional fields', () => {
  const prompt = buildInteriorPrompt({room:'Stue', style:'Japandi', wishes:'Lysere vegger', keep:'Sofa', colors:'eik', budget:'20 000 kr', dimensions:'', intensity:'Moderat fornyelse', concept:'Familievennlig'});
  for (const text of ['Stue', 'Japandi', 'Lysere vegger', 'Sofa', 'eik', '20 000 kr', 'Familievennlig']) assert.ok(prompt.includes(text));
  assert.ok(!prompt.includes('Oppgitte mål'));
});

test('rombrief kan brukes uten bilde og inkluderer valgfritt lys og utsnitt', () => {
  const brief = {room:'Bad', style:'Retro', wishes:'', keep:'', colors:'', budget:'', dimensions:'', intensity:'Forsiktig oppfriskning', concept:'Balansert', palette:'Varme jordfarger', materials:'Eik og lin', light:'Mykt dagslys', framing:'Øyehøyde'};
  const textOnly = buildInteriorPrompt(brief, false);
  assert.match(textOnly, /interiørfoto/);
  assert.doesNotMatch(textOnly, /opplastede rombildet|Behold rommets planløsning|Brukerens ønsker: \./);
  for (const value of ['Varme jordfarger', 'Eik og lin', 'Mykt dagslys', 'Øyehøyde']) assert.ok(textOnly.includes(value));
  const withPhoto = buildInteriorPrompt({ ...brief, wishes: 'Nye vegger' }, true);
  assert.match(withPhoto, /opplastede rombildet/);
  assert.match(withPhoto, /Nye vegger/);
});

test('interiørvalg vises bare for interiørbeskrivelser', () => {
  const brief = {room:'Bad', style:'Retro', wishes:'', keep:'', colors:'', budget:'', dimensions:'', intensity:'', concept:''};
  assert.ok(isInteriorPrompt(buildInteriorPrompt(brief, true)));
  assert.ok(isInteriorPrompt(buildInteriorPrompt(brief, false)));
  assert.ok(!isInteriorPrompt('Nærbilde portrett av en ung kvinne ved et regnvått vindu'));
});
