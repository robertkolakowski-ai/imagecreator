import assert from 'node:assert/strict';
import test from 'node:test';
import { readEarlierChanges, withEarlierChange } from '../agents/studio-graph/earlierChanges';
import { interpretStudioInstructionServer } from '../server/intentInterpreter';
import { editSteps, resolveDegreeFollowUp, type EditStep } from '../src/services/followUp';
import type { StudioImageItem } from '../src/types/studio';

const steps = (...texts: Array<string | [string, string]>): EditStep[] =>
  texts.map((t, i) => ({ id: String(i), typed: Array.isArray(t) ? t[0] : t, instruction: Array.isArray(t) ? t[1] : t }));

test('«litt mindre» blir en hel beskjed ut fra endringen før', () => {
  const sky = steps('Gjør himmelen mørkere');
  for (const [text, expected] of [
    ['litt mindre', 'Gjør himmelen litt lysere'],
    ['Litt mindre.', 'Gjør himmelen litt lysere'],
    ['mye mindre', 'Gjør himmelen mye lysere'],
    ['for mye', 'Gjør himmelen litt lysere'],
    ['ikke så mye', 'Gjør himmelen litt lysere'],
    ['litt mer', 'Gjør himmelen enda litt mørkere'],
    ['mye mer', 'Gjør himmelen mye mørkere'],
  ]) assert.equal(resolveDegreeFollowUp(text, sky), expected, text);
  assert.equal(resolveDegreeFollowUp('litt mindre', steps('gjør lyset litt varmere, takk')), null);
  assert.equal(resolveDegreeFollowUp('litt mindre', steps('gjør hunden litt større')), 'gjør hunden litt mindre');
});

test('«litt mindre» to ganger snur ikke endringen', () => {
  const twice = steps('gjør himmelen mørkere', ['litt mindre', 'gjør himmelen litt lysere']);
  assert.equal(resolveDegreeFollowUp('litt mindre', twice), 'gjør himmelen litt lysere');
  assert.equal(resolveDegreeFollowUp('litt mer', twice), 'gjør himmelen enda litt mørkere');
});

test('appen gjetter ikke når det er uklart hva som menes', () => {
  assert.equal(resolveDegreeFollowUp('litt mindre', []), null);
  assert.equal(resolveDegreeFollowUp('litt mindre', steps('legg til en hund')), null);
  assert.equal(resolveDegreeFollowUp('litt mindre', steps('gjør himmelen mørkere og huset lysere')), null);
  assert.equal(resolveDegreeFollowUp('litt mindre', steps('gjør himmelen mørkere og fjern bilen')), null);
  assert.equal(resolveDegreeFollowUp('litt mindre', steps('lag mindre støy')), null);
  assert.equal(resolveDegreeFollowUp('litt mindre bil', steps('gjør himmelen mørkere')), null);
  assert.equal(resolveDegreeFollowUp('gjør huset mindre', steps('gjør himmelen mørkere')), null);
});

test('samtalen følger versjonen man står på', () => {
  const item = (id: string, before?: string, promptNo = id, typedPrompt?: string) =>
    ({ id, imageUrl: `data:${id}`, compareBeforeUrl: before && `data:${before}`, promptNo, typedPrompt }) as StudioImageItem;
  const versions = [
    item('upload-1'),
    item('gen-2', 'upload-1', 'gjør himmelen mørkere'),
    item('edit-3', 'gen-2', 'gjør himmelen mørkere'),
    item('gen-4', 'edit-3', 'gjør himmelen litt lysere', 'litt mindre'),
    item('gen-5', 'upload-1', 'lag nordlys'),
  ];
  assert.deepEqual(editSteps(versions, 'gen-4').map((s) => s.typed), ['gjør himmelen mørkere', 'litt mindre']);
  assert.deepEqual(editSteps(versions, 'gen-5').map((s) => s.typed), ['lag nordlys']);
  assert.deepEqual(editSteps(versions, 'upload-1'), []);
  const same = [item('gen-1'), { ...item('gen-2', 'gen-1', 'a'), imageUrl: 'data:gen-1' }, item('gen-3', 'gen-1', 'b')];
  assert.deepEqual(editSteps(same, 'gen-3').map((s) => s.typed), ['a', 'b']);
  assert.deepEqual(editSteps([same[0], same[1], { ...same[2], parentId: 'gen-1' }], 'gen-3').map((s) => s.typed), ['b']);
  const loop = [{ ...item('gen-1', 'gen-2'), parentId: 'gen-2' }, { ...item('gen-2', 'gen-1'), parentId: 'gen-1' }];
  assert.equal(editSteps(loop, 'gen-1').length, 2);
});

test('forrige endring tas bare med når teksten trenger den', () => {
  const earlier = ['legg til en hund'];
  for (const text of ['litt mindre', 'gjør den brun', 'flytt den til venstre', 'penere', 'ta bort det'])
    assert.match(withEarlierChange(text, earlier), /legg til en hund.*: /, text);
  for (const text of ['fjern bilen til venstre', 'gjør himmelen blå', 'fjern den røde bilen', 'gjør huset større'])
    assert.equal(withEarlierChange(text, earlier), text);
  assert.equal(withEarlierChange('litt mindre', []), 'litt mindre');
});

test('listen utenfra ryddes før den brukes', () => {
  assert.deepEqual(readEarlierChanges('x'), []);
  assert.deepEqual(readEarlierChanges([1, ' a  b ', '', null, 'c', 'd', 'e', 'f']), ['c', 'd', 'e', 'f']);
  assert.equal(readEarlierChanges(['x'.repeat(900)])[0].length, 300);
});

test('språkmodellen får de tidligere endringene, men bare når et bilde endres', async () => {
  const asked: string[] = [];
  const askLanguageModel = async (_system: string, prompt: string) => {
    asked.push(prompt);
    return { ok: true as const, text: '{"englishVisualDirective":"Make the dog slightly smaller"}', costOre: 1 };
  };
  const input = { rawPrompt: 'litt mindre', genre: 'photorealism', previousInstructions: ['legg til en hund'], askLanguageModel };
  const intent = await interpretStudioInstructionServer({ ...input, isImageEdit: true });
  await interpretStudioInstructionServer({ ...input, isImageEdit: false });
  assert.match(asked[0], /EARLIER CHANGES.*"legg til en hund"/);
  assert.doesNotMatch(asked[1], /EARLIER/);
  assert.equal(intent.englishVisualDirective, 'Make the dog slightly smaller');
});
