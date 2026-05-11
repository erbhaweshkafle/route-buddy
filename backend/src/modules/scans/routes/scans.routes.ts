import { Router } from 'express';
import { requireAuth } from '../../../middleware/requireAuth.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { scansController } from '../controllers/scans.controller.js';

export const scansRouter = Router();

scansRouter.use(requireAuth);

scansRouter.post('/', asyncHandler(scansController.create));
scansRouter.get('/', asyncHandler(scansController.list));
