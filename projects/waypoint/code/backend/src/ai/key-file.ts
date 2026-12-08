import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseEncryptionKey } from './crypto';

/**
 * The key that encrypts stored API keys, kept in a file the server makes for
 * itself the first time it needs one. This lets someone add their own key in
 * the app with no setup, instead of editing environment settings first.
 *
 * Returns null only if the file cannot be written (a read-only disk), so the
 * app can still run and say so. An existing file that is not a valid key is an
 * error and is never overwritten: replacing it would make saved keys unreadable.
 */
export function loadOrCreateKeyFile(file: string): Buffer | null {
  if (existsSync(file)) {
    const key = parseEncryptionKey(readFileSync(file, 'utf8').trim());
    if (!key) throw new Error(`${file} exists but is empty. Delete it only if no API keys are saved, or restore it from a backup.`);
    return key;
  }

  try {
    mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    const created = randomBytes(32);
    // 'wx' fails if another process created the file first, so two starts cannot produce two keys.
    writeFileSync(file, `${created.toString('base64')}\n`, { flag: 'wx', mode: 0o600 });
    chmodSync(file, 0o600);
    return created;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return loadOrCreateKeyFile(file);
    console.warn(`Could not create ${file}; API keys cannot be saved until it is writable.`);
    return null;
  }
}
