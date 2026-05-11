import pg from 'pg';
const { Pool } = pg;
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

/**
 * Postgres is used ONLY for analytics_events + activity_logs.
 * We use a connection pool; no ORM to keep writes cheap.
 */
export const pgPool = new Pool({
  host: env.POSTGRES_HOST,
  port: env.POSTGRES_PORT,
  user: env.POSTGRES_USER,
  password: env.POSTGRES_PASSWORD,
  database: env.POSTGRES_DB,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pgPool.on('error', (err) => logger.error('[postgres] pool error', { err }));

export async function connectPostgres(): Promise<void> {
  // Verify connectivity at boot so we fail fast.
  const client = await pgPool.connect();
  try {
    await client.query('SELECT 1');
    logger.info('[postgres] connected');
  } finally {
    client.release();
  }
}

export async function disconnectPostgres(): Promise<void> {
  await pgPool.end();
}

export async function isPostgresHealthy(): Promise<boolean> {
  try {
    const client = await pgPool.connect();
    try {
      await client.query('SELECT 1');
      return true;
    } finally {
      client.release();
    }
  } catch {
    return false;
  }
}
