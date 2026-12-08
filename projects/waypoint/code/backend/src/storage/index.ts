import path from 'node:path';
import { env } from '../env';
import { createLocalStorage } from './local';

/** The app's file store. Swap this one line for an S3-compatible implementation to move off local disk. */
export const storage = createLocalStorage(path.resolve(env.UPLOAD_DIR));
export const MAX_UPLOAD_BYTES = Math.floor(env.MAX_UPLOAD_MB * 1024 * 1024);
export const USER_QUOTA_BYTES = Math.floor(env.USER_QUOTA_MB * 1024 * 1024);
