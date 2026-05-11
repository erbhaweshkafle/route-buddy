import { Router } from 'express';
import { requireAuth } from '../../../middleware/requireAuth.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { adsController } from '../controllers/ads.controller.js';

export const adsRouter = Router();

// Authenticated — we need to know the user's plan to decide if we serve ads.
adsRouter.get('/', requireAuth, asyncHandler(adsController.listForUser));
adsRouter.post('/:id/impression', requireAuth, asyncHandler(adsController.trackImpression));
adsRouter.post('/:id/click', requireAuth, asyncHandler(adsController.trackClick));
