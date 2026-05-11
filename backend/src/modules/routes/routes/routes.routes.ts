import { Router } from 'express';
import { requireAuth } from '../../../middleware/requireAuth.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { routesController } from '../controllers/routes.controller.js';

export const routesRouter = Router();

routesRouter.use(requireAuth);

routesRouter.post('/generate', asyncHandler(routesController.generate));
routesRouter.get('/:id', asyncHandler(routesController.getById));
