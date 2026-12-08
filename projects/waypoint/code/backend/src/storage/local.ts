import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, promises as fs } from 'node:fs';
import path from 'node:path';
import { Transform, type Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

export class FileTooLargeError extends Error {
  constructor(public readonly maxBytes: number) {
    super(`File is larger than ${Math.round(maxBytes / 1024 / 1024)} MB`);
    this.name = 'FileTooLargeError';
  }
}

export interface PutResult {
  size: number;
  sha256: string;
}

export interface StoredKey {
  key: string;
  modifiedMs: number;
  partial: boolean;
}

/**
 * Where uploaded bytes live. The app only ever talks to this interface, so
 * moving to S3-compatible storage later means writing another implementation,
 * not touching the routes.
 */
export interface StorageService {
  put(key: string, source: Readable, options: { maxBytes: number }): Promise<PutResult>;
  open(key: string, range?: { start: number; end: number }): Readable;
  read(key: string): Promise<Buffer>;
  size(key: string): Promise<number>;
  delete(key: string): Promise<void>;
  list(): Promise<StoredKey[]>;
}

// <user uuid>/<file uuid>.<ext> and nothing else, so a key can never name a path outside the root.
const KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]{2,5}$/;

export const isValidKey = (key: string) => KEY.test(key);

export function createLocalStorage(root: string): StorageService {
  const base = path.resolve(root);

  const resolve = (key: string): string => {
    if (!isValidKey(key)) throw new Error('Invalid storage key');
    const full = path.resolve(base, key);
    if (!full.startsWith(base + path.sep)) throw new Error('Invalid storage key');
    return full;
  };

  return {
    async put(key, source, { maxBytes }) {
      const target = resolve(key);
      await fs.mkdir(path.dirname(target), { recursive: true });
      const partial = `${target}.part`;
      const hash = createHash('sha256');
      let size = 0;

      const meter = new Transform({
        transform(chunk: Buffer, _encoding, callback) {
          size += chunk.length;
          if (size > maxBytes) return callback(new FileTooLargeError(maxBytes));
          hash.update(chunk);
          callback(null, chunk);
        },
      });

      try {
        await pipeline(source, meter, createWriteStream(partial, { flags: 'wx' }));
        await fs.rename(partial, target);
      } catch (error) {
        await fs.rm(partial, { force: true });
        throw error;
      }
      return { size, sha256: hash.digest('hex') };
    },

    open: (key, range) => createReadStream(resolve(key), range),
    // async so an invalid key is a rejected promise, the same as every other failure here
    read: async (key) => fs.readFile(resolve(key)),
    size: async (key) => (await fs.stat(resolve(key))).size,
    delete: async (key) => fs.rm(resolve(key), { force: true }),

    async list() {
      const out: StoredKey[] = [];
      let owners: string[];
      try {
        owners = await fs.readdir(base);
      } catch {
        return out; // nothing has been uploaded yet
      }
      for (const owner of owners) {
        let files: string[];
        try {
          files = await fs.readdir(path.join(base, owner));
        } catch {
          continue;
        }
        for (const file of files) {
          const partial = file.endsWith('.part');
          const key = `${owner}/${partial ? file.slice(0, -5) : file}`;
          if (!isValidKey(key)) continue;
          const stat = await fs.stat(path.join(base, owner, file));
          out.push({ key, modifiedMs: stat.mtimeMs, partial });
        }
      }
      return out;
    },
  };
}
