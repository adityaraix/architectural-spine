import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

/**
 * AES-256-GCM for stored API keys. The output is `v1:<iv>:<tag>:<ciphertext>`
 * (all base64url). The `v1` prefix is the key version, so a future key
 * rotation can tell which key an old value needs.
 */
const VERSION = 'v1';

export class EncryptionUnavailableError extends Error {
  constructor() {
    super('API keys cannot be stored because the server could not create its encryption key file. Make the data folder writable, or set ENCRYPTION_KEY (see .env.example).');
    this.name = 'EncryptionUnavailableError';
  }
}

/** Accepts a base64-encoded 32-byte key (e.g. `openssl rand -base64 32`). */
export function parseEncryptionKey(value: string | undefined): Buffer | null {
  if (!value) return null;
  const key = Buffer.from(value, 'base64');
  if (key.length !== 32) {
    throw new Error('ENCRYPTION_KEY must be 32 bytes, base64-encoded (generate one with: openssl rand -base64 32)');
  }
  return key;
}

export function encryptSecret(plaintext: string, key: Buffer | null): string {
  if (!key) throw new EncryptionUnavailableError();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return [VERSION, iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), ciphertext.toString('base64url')].join(':');
}

export function decryptSecret(stored: string, key: Buffer | null): string {
  if (!key) throw new EncryptionUnavailableError();
  const [version, iv, tag, ciphertext] = stored.split(':');
  if (version !== VERSION || !iv || !tag || !ciphertext) throw new Error('Unrecognised encrypted value');
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64url')), decipher.final()]).toString('utf8');
}

/** What the UI may show about a key: its last four characters, nothing else. */
export function keyHint(secret: string): string {
  return secret.length <= 4 ? '••••' : `…${secret.slice(-4)}`;
}
