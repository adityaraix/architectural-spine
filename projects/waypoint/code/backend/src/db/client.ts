import { PrismaClient } from '@prisma/client';
import { env } from '../env';

export const db = new PrismaClient({
  log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

export type Database = typeof db;
