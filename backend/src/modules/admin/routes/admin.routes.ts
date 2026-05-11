import { Router } from 'express';
import { requireAuth, requireRole } from '../../../middleware/requireAuth.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { adminController } from '../controllers/admin.controller.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin'));

// Users
adminRouter.get('/users', asyncHandler(adminController.listUsers));
adminRouter.post('/users/:id/disable', asyncHandler(adminController.disableUser));
adminRouter.post('/users/:id/enable', asyncHandler(adminController.enableUser));

// Parcels
adminRouter.get('/parcels', asyncHandler(adminController.listParcels));

// Subscriptions
adminRouter.get('/subscriptions', asyncHandler(adminController.listSubscriptions));

// Ads CRUD
adminRouter.get('/ads', asyncHandler(adminController.listAds));
adminRouter.post('/ads', asyncHandler(adminController.createAd));
adminRouter.put('/ads/:id', asyncHandler(adminController.updateAd));
adminRouter.delete('/ads/:id', asyncHandler(adminController.deleteAd));

// Logs + analytics
adminRouter.get('/logs', asyncHandler(adminController.listLogs));
adminRouter.get('/analytics', asyncHandler(adminController.analyticsSummary));
