import type { Request, Response } from 'express';
import { adRepository } from '../../ads/repositories/ad.repository.js';
import {
  AdIdParam,
  CreateAdDto,
  ListAdsAdminQuery,
  UpdateAdDto,
} from '../../ads/dto/ad.dto.js';
import { userRepository } from '../../users/repositories/user.repository.js';
import { toPublicUser } from '../../users/mappers/user.mapper.js';
import { activityLogRepository } from '../../activity-logs/repositories/activity-log.repository.js';
import { analyticsRepository } from '../../analytics/repositories/analytics.repository.js';
import { ok } from '../../../utils/response.js';
import { PaginationQuerySchema, ObjectIdSchema } from '../../../shared/validators/common.js';
import { NotFoundError } from '../../../shared/exceptions/AppError.js';
import { UserModel } from '../../users/user.model.js';
import { z } from 'zod';

/**
 * Admin endpoints. All mounted behind requireRole('admin').
 * Keep logic thin — admins get the repository truth.
 */

const ListUsersQuery = PaginationQuerySchema.extend({
  search: z.string().trim().min(1).max(120).optional(),
  plan: z.enum(['free', 'premium']).optional(),
});

const ListLogsQuery = PaginationQuerySchema.extend({
  userId: ObjectIdSchema.optional(),
  action: z.string().trim().max(80).optional(),
});

const AnalyticsSummaryQuery = z.object({
  eventType: z.string().trim().default('user.login'),
  days: z.coerce.number().int().min(1).max(90).default(30),
});

export const adminController = {
  // ── Users ───────────────────────────────────────────
  async listUsers(req: Request, res: Response) {
    const { page, limit, search, plan } = ListUsersQuery.parse(req.query);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {};
    if (plan) filter.subscriptionPlan = plan;
    if (search) {
      const re = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ fullName: re }, { email: re }, { phone: re }];
    }
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      UserModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).exec(),
      UserModel.countDocuments(filter).exec(),
    ]);
    return ok(
      res,
      {
        items: items.map((u) => toPublicUser(u)),
        page,
        limit,
        total,
        hasMore: skip + items.length < total,
      },
      'Users'
    );
  },

  async disableUser(req: Request, res: Response) {
    const { id } = z.object({ id: ObjectIdSchema }).parse(req.params);
    const user = await userRepository.updateById(id, { $set: { disabled: true } });
    if (!user) throw new NotFoundError('User not found');
    return ok(res, { user: toPublicUser(user) }, 'User disabled');
  },

  async enableUser(req: Request, res: Response) {
    const { id } = z.object({ id: ObjectIdSchema }).parse(req.params);
    const user = await userRepository.updateById(id, { $set: { disabled: false } });
    if (!user) throw new NotFoundError('User not found');
    return ok(res, { user: toPublicUser(user) }, 'User enabled');
  },

  // ── Ads CRUD ────────────────────────────────────────
  async listAds(req: Request, res: Response) {
    const { page, limit } = ListAdsAdminQuery.parse(req.query);
    const result = await adRepository.listAll({ page, limit });
    return ok(
      res,
      {
        items: result.items.map((a) => a.toJSON()),
        page: result.page,
        limit: result.limit,
        total: result.total,
        hasMore: result.hasMore,
      },
      'Ads'
    );
  },

  async createAd(req: Request, res: Response) {
    const input = CreateAdDto.parse(req.body);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const doc = await adRepository.create(input as any);
    return ok(res, { ad: doc.toJSON() }, 'Ad created', 201);
  },

  async updateAd(req: Request, res: Response) {
    const { id } = AdIdParam.parse(req.params);
    const patch = UpdateAdDto.parse(req.body);
    const updated = await adRepository.updateById(id, { $set: patch });
    if (!updated) throw new NotFoundError('Ad not found');
    return ok(res, { ad: updated.toJSON() }, 'Ad updated');
  },

  async deleteAd(req: Request, res: Response) {
    const { id } = AdIdParam.parse(req.params);
    const deleted = await adRepository.deleteById(id);
    if (!deleted) throw new NotFoundError('Ad not found');
    return ok(res, { id }, 'Ad deleted');
  },

  // ── Logs + Analytics ────────────────────────────────
  async listLogs(req: Request, res: Response) {
    const query = ListLogsQuery.parse(req.query);
    const args: Parameters<typeof activityLogRepository.list>[0] = {
      page: query.page,
      limit: query.limit,
    };
    if (query.userId) args.userId = query.userId;
    if (query.action) args.action = query.action;
    const result = await activityLogRepository.list(args);
    return ok(res, result, 'Logs');
  },

  async analyticsSummary(req: Request, res: Response) {
    const { eventType, days } = AnalyticsSummaryQuery.parse(req.query);
    const series = await analyticsRepository.dailyCounts(eventType, days);
    const totalUsers = await UserModel.countDocuments().exec();
    const premiumUsers = await UserModel.countDocuments({ subscriptionPlan: 'premium' }).exec();
    return ok(
      res,
      {
        kpis: { totalUsers, premiumUsers, freeUsers: totalUsers - premiumUsers },
        series: { eventType, days, points: series },
      },
      'Analytics summary'
    );
  },
};
