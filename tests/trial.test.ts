import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { TRIAL_PHOTOS, TRIAL_TASKS } from '../src/data/trialTasks';
import { photoFor, readyTasks, summary, taskCostOre, trialCostOre, trialReport, type TrialRun } from '../src/services/trial';

test('prøven har 24 oppgaver med hvert sitt nummer, og eksempelbildene finnes', () => {
  assert.deepEqual(TRIAL_TASKS.map((t) => t.id), Array.from({ length: 24 }, (_, i) => i + 1));
  for (const { example } of Object.values(TRIAL_PHOTOS)) {
    if (example) assert.ok(existsSync(`public${example}`), example);
  }
});

test('oppgaver uten bilde hoppes over til du har valgt et', () => {
  assert.equal(readyTasks({}).length, 20);
  assert.equal(readyTasks({ group: 'data:,', old: 'data:,' }).length, 24);
  const person = TRIAL_TASKS.find((t) => t.photo === 'person')!;
  assert.equal(photoFor(person, {}), TRIAL_PHOTOS.person.example);
  assert.equal(photoFor(person, { person: 'data:mitt' }), 'data:mitt');
});

test('prisen følger modellen, og gratis koster ingenting', () => {
  assert.equal(trialCostOre(TRIAL_TASKS, 'free'), 0);
  // 22 bilder til 40 øre og to restaureringer til 59 øre.
  assert.equal(trialCostOre(TRIAL_TASKS, 'nano_banana'), 22 * 40 + 2 * 59);
  const withText = TRIAL_TASKS.find((t) => t.id === 5)!;
  assert.equal(taskCostOre(withText, 'auto'), 60);
});

test('resultatet telles og beskrives uten bildene', () => {
  const run: TrialRun = {
    startedAt: '2026-12-28T18:00:00Z',
    model: 'nano_banana',
    photos: { person: 'data:image/jpeg;base64,HEMMELIG' },
    results: {
      1: { imageUrl: 'data:image/jpeg;base64,SVAR', costOre: 40, correct: true },
      2: { imageUrl: 'data:image/jpeg;base64,SVAR', costOre: 40, correct: false, reason: 'Endret for mye' },
      3: { imageUrl: 'data:image/jpeg;base64,SVAR', costOre: 40 },
      4: { error: 'Tjenesten er opptatt.', costOre: 0 },
    },
  };
  assert.deepEqual(summary(run), { correct: 1, judged: 2, made: 3, costOre: 120 });
  const report = trialReport(run);
  assert.match(report, /1 riktige av 2 vurderte/);
  assert.match(report, /2\. .*: feil: Endret for mye/);
  assert.match(report, /4\. .*: ikke laget \(Tjenesten er opptatt\.\)/);
  assert.doesNotMatch(report, /data:|HEMMELIG|SVAR/);
});
