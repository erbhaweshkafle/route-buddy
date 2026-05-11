import { Router } from 'express';
import { requireAuth } from '../../../middleware/requireAuth.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { analyticsController } from '../controllers/analytics.controller.js';

export const analyticsRouter = Router();

analyticsRouter.post('/event', requireAuth, asyncHandler(analyticsController.trackEvent));
