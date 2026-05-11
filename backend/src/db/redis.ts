import { Redis } from 'ioredis';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

/**
 * Redis is used for:
 * - JWT/session cache
 * - route cache (OSRM results)
 * - API response cache
 * - rate limiting counters
 */
export const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
});

redis.on('error', (err) => logger.error('[redis] error', { err }));
redis.on('reconnecting', () => logger.warn('[redis] reconnecting'));

export async function connectRedis(): Promise<void> {
  await redis.connect();
  await redis.ping();
  logger.info('[redis] connected');
}

export async function disconnectRedis(): Promise<void> {
  redis.disconnect();
}

export async function isRedisHealthy(): Promise<boolean> {
  try {
    const pong = await redis.ping();
    return pong === 'PONG';
  } catch {
    return false;
  }
}
