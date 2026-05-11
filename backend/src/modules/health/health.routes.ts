import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ok } from '../../utils/response.js';
import { isMongoHealthy } from '../../db/mongo.js';
import { isPostgresHealthy } from '../../db/postgres.js';
import { isRedisHealthy } from '../../db/redis.js';

export const healthRouter = Router();

/**
 * GET /health — liveness + dependency readiness.
 * Returns 200 if the process is alive. Dependency statuses are reported
 * individually so orchestrators can distinguish liveness from readiness.
 */
healthRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const [mongo, postgres, redis] = await Promise.all([
      isMongoHealthy(),
      isPostgresHealthy(),
      isRedisHealthy(),
    ]);

    const allHealthy = mongo && postgres && redis;

    return ok(
      res,
      {
        status: allHealthy ? 'ok' : 'degraded',
        uptimeSec: Math.round(process.uptime()),
        dependencies: { mongo, postgres, redis },
        timestamp: new Date().toISOString(),
      },
      allHealthy ? 'All systems healthy' : 'One or more dependencies unavailable'
    );
  })
);
