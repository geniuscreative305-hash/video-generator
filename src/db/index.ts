import { neon } from '@neondatabase/serverless';
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { cleanEnv } from '@/lib/env';
import * as schema from './schema';

export type Database = NeonHttpDatabase<typeof schema>;

let cachedDb: Database | null = null;

export function isDatabaseConfigured(): boolean {
  const url = cleanEnv(process.env.DATABASE_URL);
  if (!url) return false;
  if (url.includes('ep-your-neon-host') || url.includes('user:password@')) {
    return false;
  }
  return url.startsWith('postgres://') || url.startsWith('postgresql://');
}

export function getDb(): Database | null {
  const url = cleanEnv(process.env.DATABASE_URL);
  if (!isDatabaseConfigured()) {
    return null;
  }
  if (!cachedDb) {
    const sql = neon(url);
    cachedDb = drizzle(sql, { schema });
  }
  return cachedDb;
}

export { schema };

