import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptySyncState, fingerprint, planSync } from '../src/services/librarySync';

const known = (fp: string, at: string) => ({ fingerprint: fp, updatedAt: at });
const none = { push: [], pull: [], removeLocal: [], removeRemote: [] };

test('nytt lokalt lastes opp, nytt i skyen hentes ned', () => {
  const plan = planSync(new Map([['a', '1']]), [{ id: 'b', updated_at: 't1' }], emptySyncState());
  assert.deepEqual(plan, { ...none, push: ['a'], pull: ['b'] });
});

test('uendret innhold gir ingen trafikk', () => {
  const state = { ...emptySyncState(), synced: { a: known('1', 't1') } };
  assert.deepEqual(planSync(new Map([['a', '1']]), [{ id: 'a', updated_at: 't1' }], state), none);
});

test('tom nettleser henter alt på nytt og sletter aldri i skyen', () => {
  const state = { ...emptySyncState(), synced: { a: known('1', 't1') } };
  assert.deepEqual(planSync(new Map(), [{ id: 'a', updated_at: 't1' }], state), { ...none, pull: ['a'] });
});

test('uttrykkelig sletting fjernes fra skyen og hentes ikke tilbake', () => {
  const state = { ...emptySyncState(), synced: { a: known('1', 't1') }, pendingDeletes: ['a'] };
  assert.deepEqual(planSync(new Map(), [{ id: 'a', updated_at: 't1' }], state), { ...none, removeRemote: ['a'] });
});

test('slettet på en annen enhet fjernes lokalt', () => {
  const state = { ...emptySyncState(), synced: { a: known('1', 't1') } };
  assert.deepEqual(planSync(new Map([['a', '1']]), [], state), { ...none, removeLocal: ['a'] });
});

test('en annen fane med gammel liste laster ikke opp det som er slettet', () => {
  const state = { ...emptySyncState(), deleted: ['a'] };
  assert.deepEqual(planSync(new Map([['a', '1']]), [], state), { ...none, removeLocal: ['a'] });
});

test('endret lokalt lastes opp, endret i skyen hentes, lokal endring vinner ved konflikt', () => {
  const state = { ...emptySyncState(), synced: { a: known('1', 't1'), b: known('1', 't1'), c: known('1', 't1') } };
  const plan = planSync(
    new Map([['a', '2'], ['b', '1'], ['c', '2']]),
    [{ id: 'a', updated_at: 't1' }, { id: 'b', updated_at: 't2' }, { id: 'c', updated_at: 't2' }],
    state
  );
  assert.deepEqual(plan, { ...none, push: ['a', 'c'], pull: ['b'] });
});

test('fingeravtrykk er uavhengig av feltrekkefølge, men ser endret bilde', () => {
  const image = (c: string) => 'data:image/png;base64,' + 'A'.repeat(5000) + c.repeat(300);
  assert.equal(fingerprint({ a: 1, b: { c: 2, d: 3 } }), fingerprint({ b: { d: 3, c: 2 }, a: 1 }));
  assert.notEqual(fingerprint({ imageUrl: image('B') }), fingerprint({ imageUrl: image('C') }));
});
