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
import { DeliveryStatusEnum } from '../../parcels/dto/parcel.dto.js';
import { ParcelModel } from '../../parcels/parcel.model.js';
import { SubscriptionModel } from '../../subscriptions/subscription.model.js';
import { PREMIUM_PRICE_USD } from '../../../shared/constants/domain.js';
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

const ListParcelsQuery = PaginationQuerySchema.extend({
  status: DeliveryStatusEnum.optional(),
  search: z.string().trim().min(1).max(120).optional(),
  userId: ObjectIdSchema.optional(),
});

const ListSubscriptionsQuery = PaginationQuerySchema.extend({
  status: z
    .enum(['inactive', 'trialing', 'active', 'past_due', 'canceled', 'expired'])
    .optional(),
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

  // ── Parcels (cross-user) ────────────────────────────
  async listParcels(req: Request, res: Response) {
    const { page, limit, status, search, userId } = ListParcelsQuery.parse(req.query);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {};
    if (status) filter.deliveryStatus = status;
    if (userId) filter.userId = userId;
    if (search) {
      const re = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { trackingNumber: re },
        { recipientName: re },
        { address: re },
        { courierName: re },
      ];
    }
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      ParcelModel.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('userId', 'fullName email')
        .lean()
        .exec(),
      ParcelModel.countDocuments(filter).exec(),
    ]);
    return ok(
      res,
      {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        items: items.map((p: any) => ({
          id: String(p._id),
          trackingNumber: p.trackingNumber,
          courierName: p.courierName,
          recipientName: p.recipientName,
          address: p.address,
          deliveryStatus: p.deliveryStatus,
          createdAt: p.createdAt,
          user: p.userId
            ? {
                id: String(p.userId._id ?? p.userId),
                fullName: p.userId.fullName,
                email: p.userId.email,
              }
            : null,
        })),
        page,
        limit,
        total,
        hasMore: skip + items.length < total,
      },
      'Parcels'
    );
  },

  // ── Subscriptions (cross-user) ──────────────────────
  async listSubscriptions(req: Request, res: Response) {
    const { page, limit, status } = ListSubscriptionsQuery.parse(req.query);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {};
    if (status) filter.status = status;
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      SubscriptionModel.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('userId', 'fullName email')
        .lean()
        .exec(),
      SubscriptionModel.countDocuments(filter).exec(),
    ]);
    return ok(
      res,
      {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        items: items.map((s: any) => ({
          id: String(s._id),
          plan: s.plan,
          paymentProvider: s.paymentProvider,
          providerCustomerId: s.providerCustomerId,
          providerSubscriptionId: s.providerSubscriptionId,
          amount: s.amount,
          currency: s.currency,
          status: s.status,
          startedAt: s.startedAt,
          expiresAt: s.expiresAt,
          user: s.userId
            ? {
                id: String(s.userId._id ?? s.userId),
                fullName: s.userId.fullName,
                email: s.userId.email,
              }
            : null,
        })),
        page,
        limit,
        total,
        hasMore: skip + items.length < total,
      },
      'Subscriptions'
    );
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

    const [totalUsers, premiumUsers, totalParcels, parcelsInLast7d, activeSubs, trialingSubs] =
      await Promise.all([
        UserModel.countDocuments().exec(),
        UserModel.countDocuments({ subscriptionPlan: 'premium' }).exec(),
        ParcelModel.countDocuments().exec(),
        ParcelModel.countDocuments({
          createdAt: { $gte: new Date(Date.now() - 7 * 86400 * 1000) },
        }).exec(),
        SubscriptionModel.countDocuments({ status: 'active' }).exec(),
        SubscriptionModel.countDocuments({ status: 'trialing' }).exec(),
      ]);

    // Deliveries breakdown by status.
    const statusAgg = await ParcelModel.aggregate<{ _id: string; count: number }>([
      { $group: { _id: '$deliveryStatus', count: { $sum: 1 } } },
    ]);
    const parcelsByStatus: Record<string, number> = {};
    for (const row of statusAgg) parcelsByStatus[row._id] = row.count;

    // Revenue estimate: active premium × $29/mo. Stripe-stub friendly.
    const mrrUsd = activeSubs * PREMIUM_PRICE_USD;

    return ok(
      res,
      {
        kpis: {
          totalUsers,
          premiumUsers,
          freeUsers: totalUsers - premiumUsers,
          totalParcels,
          parcelsLast7Days: parcelsInLast7d,
          activeSubscriptions: activeSubs,
          trialingSubscriptions: trialingSubs,
          mrrUsd,
        },
        parcelsByStatus,
        series: { eventType, days, points: series },
      },
      'Analytics summary'
    );
  },
};
