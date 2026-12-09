import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MIN_PBKDF2_ITERATIONS,
  PBKDF2_ITERATIONS,
  VaultError,
  decryptWithPassphrase,
  encryptWithPassphrase,
  isVaultEnvelope,
} from '../src/services/keyVault';

const SECRET = JSON.stringify({ falKey: 'fal_abc123', hfToken: 'hf_xyz', accessPin: '4711' });

describe('keyVault', () => {
  it('bruker minst 210 000 PBKDF2-runder', () => {
    assert.ok(PBKDF2_ITERATIONS >= MIN_PBKDF2_ITERATIONS);
    assert.ok(MIN_PBKDF2_ITERATIONS >= 210_000);
  });

  it('krypterer og dekrypterer (round-trip) uten å lekke klartekst i konvolutten', async () => {
    const env = await encryptWithPassphrase(SECRET, 'riktig hest batteri');
    assert.ok(isVaultEnvelope(env));
    assert.equal(env.v, 1);
    assert.equal(env.kdf, 'PBKDF2-SHA256');
    assert.ok(!JSON.stringify(env).includes('fal_abc123'));
    // Går gjennom JSON slik localStorage gjør
    const stored = JSON.parse(JSON.stringify(env));
    assert.equal(await decryptWithPassphrase(stored, 'riktig hest batteri'), SECRET);
  });

  it('bruker nytt salt og ny IV for hver kryptering', async () => {
    const a = await encryptWithPassphrase(SECRET, 'samme passfrase');
    const b = await encryptWithPassphrase(SECRET, 'samme passfrase');
    assert.notEqual(a.salt, b.salt);
    assert.notEqual(a.iv, b.iv);
    assert.notEqual(a.ct, b.ct);
  });

  it('avviser feil passfrase', async () => {
    const env = await encryptWithPassphrase(SECRET, 'riktig hest batteri');
    await assert.rejects(
      () => decryptWithPassphrase(env, 'feil hest batteri'),
      (e: unknown) => e instanceof VaultError && e.code === 'wrong_passphrase'
    );
  });

  it('avviser for kort passfrase', async () => {
    await assert.rejects(
      () => encryptWithPassphrase(SECRET, 'kort'),
      (e: unknown) => e instanceof VaultError && e.code === 'weak_passphrase'
    );
  });

  it('oppdager endret chiffertekst', async () => {
    const env = await encryptWithPassphrase(SECRET, 'riktig hest batteri');
    const bytes = Buffer.from(env.ct, 'base64');
    bytes[0] ^= 0x01;
    const tampered = { ...env, ct: bytes.toString('base64') };
    await assert.rejects(
      () => decryptWithPassphrase(tampered, 'riktig hest batteri'),
      (e: unknown) => e instanceof VaultError && e.code === 'wrong_passphrase'
    );
  });

  it('oppdager endret IV, salt og rundetall (bundet som AAD)', async () => {
    const env = await encryptWithPassphrase(SECRET, 'riktig hest batteri');
    const iv = Buffer.from(env.iv, 'base64');
    iv[0] ^= 0x01;
    await assert.rejects(() =>
      decryptWithPassphrase({ ...env, iv: iv.toString('base64') }, 'riktig hest batteri')
    );
    const salt = Buffer.from(env.salt, 'base64');
    salt[0] ^= 0x01;
    await assert.rejects(() =>
      decryptWithPassphrase({ ...env, salt: salt.toString('base64') }, 'riktig hest batteri')
    );
    await assert.rejects(() =>
      decryptWithPassphrase({ ...env, iter: env.iter + 1 }, 'riktig hest batteri')
    );
  });

  it('avviser ugyldige, nedgraderte og ukjente konvolutter', async () => {
    const env = await encryptWithPassphrase(SECRET, 'riktig hest batteri');
    await assert.rejects(
      () => decryptWithPassphrase({ nope: true }, 'x'),
      (e: unknown) => e instanceof VaultError && e.code === 'corrupt'
    );
    await assert.rejects(
      () => decryptWithPassphrase({ ...env, iter: 1000 }, 'riktig hest batteri'),
      (e: unknown) => e instanceof VaultError && e.code === 'corrupt'
    );
    await assert.rejects(
      () => decryptWithPassphrase({ ...env, v: 2 }, 'riktig hest batteri'),
      (e: unknown) => e instanceof VaultError && e.code === 'unsupported'
    );
    await assert.rejects(
      () => decryptWithPassphrase({ ...env, salt: '!!!' }, 'riktig hest batteri'),
      (e: unknown) => e instanceof VaultError && e.code === 'corrupt'
    );
  });
});
