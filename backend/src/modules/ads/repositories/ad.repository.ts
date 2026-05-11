import { AdModel, type AdDoc } from '../ad.model.js';
import { BaseRepository } from '../../../shared/repositories/BaseRepository.js';
import type { PaginatedResult, PaginationParams } from '../../../shared/types/domain.js';

export type AdPlacement = 'banner' | 'startup_overlay';

export class AdRepository extends BaseRepository<AdDoc> {
  constructor() {
    super(AdModel);
  }

  async create(doc: Partial<AdDoc>): Promise<AdDoc> {
    return AdModel.create(doc);
  }

  /**
   * Active ads for the given placement, honoring optional start/end windows.
   * Sorted by priority desc then newest first.
   */
  listActive(placement: AdPlacement): Promise<AdDoc[]> {
    const now = new Date();
    return AdModel.find({
      active: true,
      placement,
      $and: [
        { $or: [{ startAt: null }, { startAt: { $lte: now } }] },
        { $or: [{ endAt: null }, { endAt: { $gte: now } }] },
      ],
    })
      .sort({ priority: -1, createdAt: -1 })
      .limit(10)
      .exec();
  }

  listAll(pagination: PaginationParams): Promise<PaginatedResult<AdDoc>> {
    return this.paginate({}, pagination, { createdAt: -1 });
  }

  incrementImpressions(adId: string): Promise<unknown> {
    return AdModel.updateOne({ _id: adId }, { $inc: { impressions: 1 } }).exec();
  }

  incrementClicks(adId: string): Promise<unknown> {
    return AdModel.updateOne({ _id: adId }, { $inc: { clicks: 1 } }).exec();
  }
}

export const adRepository = new AdRepository();
