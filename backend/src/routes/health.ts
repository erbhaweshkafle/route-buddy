import { Router, type Request, type Response } from 'express';
import mongoose from 'mongoose';
import { createClient, type RedisClientType } from 'redis';
import pg from 'pg';
import { config } from '../config/index.js';

const router = Router();

// Shared Postgres pool - reused across health check requests to avoid connection churn
const pgPool = new pg.Pool({ connectionString: config.postgresUri, max: 2 });

// Shared Redis client - reused across health check requests to avoid connection churn
let redisClient: RedisClientType | null = null;

async function getRedisClient(): Promise<RedisClientType> {
  if (!redisClient || !redisClient.isOpen) {
    redisClient = createClient({ url: config.redisUrl }) as RedisClientType;
    await redisClient.connect();
  }
  return redisClient;
}

router.get('/', async (_req: Request, res: Response): Promise<void> => {
  const status: Record<string, string> = {
    server: 'ok',
    mongo: 'unknown',
    postgres: 'unknown',
    redis: 'unknown',
  };

  // Check MongoDB (already uses shared mongoose connection)
  try {
    const mongoState = mongoose.connection.readyState;
    status.mongo = mongoState === 1 ? 'connected' : 'disconnected';
  } catch {
    status.mongo = 'error';
  }

  // Check PostgreSQL via shared pool
  try {
    await pgPool.query('SELECT 1');
    status.postgres = 'connected';
  } catch {
    status.postgres = 'disconnected';
  }

  // Check Redis via shared client
  try {
    const client = await getRedisClient();
    await client.ping();
    status.redis = 'connected';
  } catch {
    status.redis = 'disconnected';
  }

  const allHealthy = status.mongo === 'connected' &&
    status.postgres === 'connected' &&
    status.redis === 'connected';

  res.status(allHealthy ? 200 : 503).json(status);
});

export default router;
