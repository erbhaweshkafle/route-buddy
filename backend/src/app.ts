import compression from 'compression';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { defaultRateLimiter } from './middleware/rateLimit.js';
import { requestIdMiddleware } from './middleware/requestContext.js';
import { healthRouter } from './modules/health/health.routes.js';

/**
 * Builds the Express app. Kept separate from server.ts so it's unit-testable
 * with Supertest without binding to a port.
 */
export function createApp(): Express {
  const app = express();

  // Trust the first proxy hop (Nginx) so req.ip reflects the real client.
  app.set('trust proxy', 1);

  // Assign/propagate X-Request-ID and seed the per-request ALS context.
  // Must come before any middleware that logs.
  app.use(requestIdMiddleware);

  // Security & infra
  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigins.length ? env.corsOrigins : false,
      credentials: true,
    })
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Request logging — skipped in test to keep output clean
  if (!env.isTest) {
    app.use(morgan(env.isProd ? 'combined' : 'dev'));
  }

  // Default rate limiter for all /api/v1/* routes. Specific modules can
  // replace or stack stricter limiters on sensitive endpoints (e.g. /auth).
  app.use(env.API_PREFIX, defaultRateLimiter);

  // Feature routers
  app.use(`${env.API_PREFIX}/health`, healthRouter);

  // 404 + error handling MUST be last
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
