import { neon } from '@neondatabase/serverless';
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from './schema';

export type Database = NeonHttpDatabase<typeof schema>;

let cachedDb: Database | null = null;

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return false;
  if (url.includes('ep-your-neon-host') || url.includes('user:password@')) {
    return false;
  }
  return url.startsWith('postgres://') || url.startsWith('postgresql://');
}

export function getDb(): Database | null {
  if (!isDatabaseConfigured()) {
    return null;
  }
  if (!cachedDb) {
    const sql = neon(process.env.DATABASE_URL!);
    cachedDb = drizzle(sql, { schema });
  }
  return cachedDb;
}

export { schema };

