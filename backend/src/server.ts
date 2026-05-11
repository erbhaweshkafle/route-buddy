import type { Server } from 'node:http';

import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectMongo, disconnectMongo } from './db/mongo.js';
import { connectPostgres, disconnectPostgres } from './db/postgres.js';
import { connectRedis, disconnectRedis } from './db/redis.js';
import { logger } from './utils/logger.js';

/**
 * Bootstrap:
 *  1. connect infra (fail fast if any dependency is unavailable)
 *  2. build express app
 *  3. start HTTP server
 *  4. register graceful-shutdown signal handlers
 */
async function bootstrap(): Promise<void> {
  await Promise.all([connectMongo(), connectPostgres(), connectRedis()]);

  const app = createApp();
  const server: Server = app.listen(env.PORT, () => {
    logger.info(`[server] listening on :${env.PORT} (${env.NODE_ENV})`);
    logger.info(`[server] API base: ${env.API_PREFIX}`);
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.info(`[server] received ${signal}, shutting down…`);
    server.close(async (closeErr) => {
      if (closeErr) logger.error('[server] error closing HTTP server', { err: closeErr });
      try {
        await Promise.allSettled([disconnectMongo(), disconnectPostgres(), disconnectRedis()]);
      } finally {
        logger.info('[server] shutdown complete');
        process.exit(closeErr ? 1 : 0);
      }
    });

    // Hard-kill after 10s if something hangs.
    setTimeout(() => {
      logger.error('[server] forced exit after timeout');
      process.exit(1);
    }, 10_000).unref();
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  process.on('unhandledRejection', (reason) => {
    logger.error('[process] unhandledRejection', { reason });
  });
  process.on('uncaughtException', (err) => {
    logger.error('[process] uncaughtException', { err });
    void shutdown('uncaughtException');
  });
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('[server] failed to bootstrap', err);
  process.exit(1);
});
