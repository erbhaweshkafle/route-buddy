import { Router } from 'express';
import { requireAuth } from '../../../middleware/requireAuth.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { usersController } from '../controllers/users.controller.js';

export const usersRouter = Router();

usersRouter.get('/profile', requireAuth, asyncHandler(usersController.getProfile));
usersRouter.put('/profile', requireAuth, asyncHandler(usersController.updateProfile));
