/**
 * Passfrase-kryptering av API-nøkler med WebCrypto (ingen avhengigheter, kjører i nettleser og Node 20+).
 *
 *   passfrase --PBKDF2-SHA256 (>= 210 000 runder, tilfeldig salt)--> AES-256-GCM (tilfeldig 96-bits IV)
 *
 * Konvolutten er versjonert JSON. Salt, IV, versjon og rundetall bindes til chifferteksten som
 * "additional authenticated data", så alle endringer i konvolutten (også kdf-parametere) avvises.
 * Passfrasen lagres aldri her.
 */

export const VAULT_VERSION = 1;
/** OWASP anbefaler 600 000 for PBKDF2-SHA256; 310 000 gir akseptabel ventetid på mobil. Minimum er 210 000. */
export const PBKDF2_ITERATIONS = 310_000;
export const MIN_PBKDF2_ITERATIONS = 210_000;
/** Øvre grense så en manipulert konvolutt ikke kan fryse nettleseren. */
export const MAX_PBKDF2_ITERATIONS = 5_000_000;
export const MIN_PASSPHRASE_LENGTH = 8;

const SALT_BYTES = 16;
const IV_BYTES = 12;

export interface VaultEnvelope {
  v: typeof VAULT_VERSION;
  kdf: 'PBKDF2-SHA256';
  cipher: 'AES-256-GCM';
  iter: number;
  /** base64 */
  salt: string;
  /** base64 */
  iv: string;
  /** base64 (chiffertekst + GCM-tag) */
  ct: string;
}

export type VaultErrorCode =
  | 'wrong_passphrase' // feil passfrase, eller data er endret (GCM kan ikke skille disse)
  | 'corrupt' // konvolutten har ugyldig form
  | 'unsupported' // ukjent versjon/algoritme
  | 'weak_passphrase'
  | 'unavailable'; // WebCrypto mangler

export class VaultError extends Error {
  readonly code: VaultErrorCode;
  constructor(code: VaultErrorCode, message: string) {
    super(message);
    this.name = 'VaultError';
    this.code = code;
  }
}

function subtle(): SubtleCrypto {
  const s = globalThis.crypto?.subtle;
  if (!s) throw new VaultError('unavailable', 'Kryptering støttes ikke i denne nettleseren.');
  return s;
}

function toB64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

type Bytes = Uint8Array<ArrayBuffer>;

function fromB64(b64: string): Bytes {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const enc = new TextEncoder();
const dec = new TextDecoder();

function aad(v: number, iter: number, salt: string): Bytes {
  return enc.encode(`imagecreator-keyvault|v${v}|${iter}|${salt}`);
}

async function deriveKey(passphrase: string, salt: Bytes, iter: number): Promise<CryptoKey> {
  const material = await subtle().importKey('raw', enc.encode(passphrase), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return subtle().deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export function isVaultEnvelope(x: unknown): x is VaultEnvelope {
  if (!x || typeof x !== 'object') return false;
  const e = x as Record<string, unknown>;
  return (
    typeof e.v === 'number' &&
    typeof e.kdf === 'string' &&
    typeof e.cipher === 'string' &&
    typeof e.iter === 'number' &&
    typeof e.salt === 'string' &&
    typeof e.iv === 'string' &&
    typeof e.ct === 'string'
  );
}

/** Krypterer en tekst (typisk JSON av nøklene) med passfrasen. */
export async function encryptWithPassphrase(
  plaintext: string,
  passphrase: string
): Promise<VaultEnvelope> {
  if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
    throw new VaultError(
      'weak_passphrase',
      `Passfrasen må være minst ${MIN_PASSPHRASE_LENGTH} tegn.`
    );
  }
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const saltB64 = toB64(salt);
  const key = await deriveKey(passphrase, salt, PBKDF2_ITERATIONS);
  const ct = new Uint8Array(
    await subtle().encrypt(
      { name: 'AES-GCM', iv, additionalData: aad(VAULT_VERSION, PBKDF2_ITERATIONS, saltB64) },
      key,
      enc.encode(plaintext)
    )
  );
  return {
    v: VAULT_VERSION,
    kdf: 'PBKDF2-SHA256',
    cipher: 'AES-256-GCM',
    iter: PBKDF2_ITERATIONS,
    salt: saltB64,
    iv: toB64(iv),
    ct: toB64(ct),
  };
}

/** Dekrypterer en konvolutt. Kaster VaultError ved feil passfrase, endret data eller ugyldig form. */
export async function decryptWithPassphrase(
  envelope: unknown,
  passphrase: string
): Promise<string> {
  if (!isVaultEnvelope(envelope)) {
    throw new VaultError('corrupt', 'De lagrede nøklene er skadet.');
  }
  if (
    envelope.v !== VAULT_VERSION ||
    envelope.kdf !== 'PBKDF2-SHA256' ||
    envelope.cipher !== 'AES-256-GCM'
  ) {
    throw new VaultError(
      'unsupported',
      'De lagrede nøklene bruker et format denne versjonen ikke støtter.'
    );
  }
  if (
    !Number.isInteger(envelope.iter) ||
    envelope.iter < MIN_PBKDF2_ITERATIONS ||
    envelope.iter > MAX_PBKDF2_ITERATIONS
  ) {
    throw new VaultError('corrupt', 'De lagrede nøklene er skadet.');
  }
  let salt: Bytes;
  let iv: Bytes;
  let ct: Bytes;
  try {
    salt = fromB64(envelope.salt);
    iv = fromB64(envelope.iv);
    ct = fromB64(envelope.ct);
  } catch {
    throw new VaultError('corrupt', 'De lagrede nøklene er skadet.');
  }
  if (iv.length !== IV_BYTES || salt.length !== SALT_BYTES || ct.length < 16) {
    throw new VaultError('corrupt', 'De lagrede nøklene er skadet.');
  }
  const key = await deriveKey(passphrase, salt, envelope.iter);
  try {
    const plain = await subtle().decrypt(
      { name: 'AES-GCM', iv, additionalData: aad(envelope.v, envelope.iter, envelope.salt) },
      key,
      ct
    );
    return dec.decode(plain);
  } catch {
    throw new VaultError(
      'wrong_passphrase',
      'Feil passfrase (eller så er de lagrede nøklene endret).'
    );
  }
}
