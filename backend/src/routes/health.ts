import { Router, type Request, type Response } from 'express';
import mongoose from 'mongoose';
import { createClient } from 'redis';
import pg from 'pg';
import { config } from '../config/index.js';

const router = Router();

router.get('/', async (_req: Request, res: Response): Promise<void> => {
  const status: Record<string, string> = {
    server: 'ok',
    mongo: 'unknown',
    postgres: 'unknown',
    redis: 'unknown',
  };

  // Check MongoDB
  try {
    const mongoState = mongoose.connection.readyState;
    status.mongo = mongoState === 1 ? 'connected' : 'disconnected';
  } catch {
    status.mongo = 'error';
  }

  // Check PostgreSQL
  try {
    const client = new pg.Client({ connectionString: config.postgresUri });
    await client.connect();
    await client.query('SELECT 1');
    await client.end();
    status.postgres = 'connected';
  } catch {
    status.postgres = 'disconnected';
  }

  // Check Redis
  try {
    const redisClient = createClient({ url: config.redisUrl });
    await redisClient.connect();
    await redisClient.ping();
    await redisClient.disconnect();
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
