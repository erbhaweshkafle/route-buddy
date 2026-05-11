import { Router } from 'express';
import { requireAuth } from '../../../middleware/requireAuth.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { parcelsController } from '../controllers/parcels.controller.js';

export const parcelsRouter = Router();

parcelsRouter.use(requireAuth);

parcelsRouter.post('/', asyncHandler(parcelsController.create));
parcelsRouter.get('/', asyncHandler(parcelsController.list));
parcelsRouter.get('/:id', asyncHandler(parcelsController.getById));
parcelsRouter.put('/:id', asyncHandler(parcelsController.update));
parcelsRouter.delete('/:id', asyncHandler(parcelsController.remove));
