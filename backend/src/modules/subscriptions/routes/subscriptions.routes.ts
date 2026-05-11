import express, { Router } from 'express';
import { requireAuth } from '../../../middleware/requireAuth.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { subscriptionsController } from '../controllers/subscriptions.controller.js';

export const subscriptionsRouter = Router();

subscriptionsRouter.get('/plans', asyncHandler(subscriptionsController.listPlans));
subscriptionsRouter.post('/upgrade', requireAuth, asyncHandler(subscriptionsController.upgrade));
subscriptionsRouter.post('/trial', requireAuth, asyncHandler(subscriptionsController.startTrial));

// Stripe webhook: raw body required for signature verification.
subscriptionsRouter.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  asyncHandler(subscriptionsController.webhook)
);
