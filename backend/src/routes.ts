import { Router } from 'express';
import { adminRouter } from './modules/admin/routes/admin.routes.js';
import { adsRouter } from './modules/ads/routes/ads.routes.js';
import { analyticsRouter } from './modules/analytics/routes/analytics.routes.js';
import { authRouter } from './modules/auth/routes/auth.routes.js';
import { docsRouter } from './modules/docs/docs.routes.js';
import { healthRouter } from './modules/health/health.routes.js';
import { parcelsRouter } from './modules/parcels/routes/parcels.routes.js';
import { routesRouter } from './modules/routes/routes/routes.routes.js';
import { subscriptionsRouter } from './modules/subscriptions/routes/subscriptions.routes.js';
import { usersRouter } from './modules/users/routes/users.routes.js';

/**
 * Single place to mount every module's router.
 * app.ts calls this and prefixes it with /api/v1.
 */
export function buildApiRouter(): Router {
  const api = Router();
  api.use('/health', healthRouter);
  api.use('/docs', docsRouter);
  api.use('/auth', authRouter);
  api.use('/users', usersRouter);
  api.use('/parcels', parcelsRouter);
  api.use('/routes', routesRouter);
  api.use('/scans', scansRouter());
  api.use('/subscriptions', subscriptionsRouter);
  api.use('/ads', adsRouter);
  api.use('/analytics', analyticsRouter);
  api.use('/admin', adminRouter);
  return api;
}

// Lazy import to avoid circular dep surprises at module init time.
import { scansRouter as scansRouterImport } from './modules/scans/routes/scans.routes.js';
function scansRouter() {
  return scansRouterImport;
}
