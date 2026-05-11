import { parcelRepository } from '../repositories/parcel.repository.js';
import { userRepository } from '../../users/repositories/user.repository.js';
import { subscriptionService } from '../../subscriptions/services/subscriptions.service.js';
import {
  ForbiddenError,
  NotFoundError,
  QuotaExceededError,
} from '../../../shared/exceptions/AppError.js';
import { FREE_PLAN_DAILY_PARCEL_LIMIT } from '../../../shared/constants/domain.js';
import type { ParcelDoc } from '../parcel.model.js';
import type {
  CreateParcelInput,
  ListParcelsQueryInput,
  UpdateParcelInput,
} from '../dto/parcel.dto.js';

function todayUtcKey(): string {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

export const parcelsService = {
  async create(userId: string, input: CreateParcelInput): Promise<ParcelDoc> {
    // Enforce the free-tier 13/day quota atomically.
    const effectivePlan = await subscriptionService.getEffectivePlan(userId);
    if (effectivePlan === 'free') {
      const today = todayUtcKey();
      const updated = await userRepository.incrementDailyParcelCount(userId, today);
      if (!updated) throw new NotFoundError('User not found');
      if ((updated.parcelsUsedToday ?? 0) > FREE_PLAN_DAILY_PARCEL_LIMIT) {
        // Roll back the increment on refusal.
        await userRepository.updateById(userId, { $inc: { parcelsUsedToday: -1 } });
        throw new QuotaExceededError(
          `Free plan limit reached (${FREE_PLAN_DAILY_PARCEL_LIMIT} parcels/day). Upgrade to premium for unlimited scans.`
        );
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return parcelRepository.create({ ...input, userId } as any);
  },

  async list(userId: string, query: ListParcelsQueryInput) {
    const { page, limit, status, search } = query;
    return parcelRepository.listForUser(
      { userId, ...(status ? { status } : {}), ...(search ? { search } : {}) },
      { page, limit }
    );
  },

  async getById(userId: string, parcelId: string): Promise<ParcelDoc> {
    const parcel = await parcelRepository.findById(parcelId);
    if (!parcel) throw new NotFoundError('Parcel not found');
    if (String(parcel.userId) !== userId) throw new ForbiddenError();
    return parcel;
  },

  async update(
    userId: string,
    parcelId: string,
    patch: UpdateParcelInput
  ): Promise<ParcelDoc> {
    await this.getById(userId, parcelId); // authZ check
    const updated = await parcelRepository.updateById(parcelId, { $set: patch });
    if (!updated) throw new NotFoundError('Parcel not found');
    return updated;
  },

  async remove(userId: string, parcelId: string): Promise<void> {
    await this.getById(userId, parcelId);
    const deleted = await parcelRepository.deleteById(parcelId);
    if (!deleted) throw new NotFoundError('Parcel not found');
  },
};
