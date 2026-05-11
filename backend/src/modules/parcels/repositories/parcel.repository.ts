import type { FilterQuery } from 'mongoose';
import { ParcelModel, type ParcelDoc } from '../parcel.model.js';
import { BaseRepository } from '../../../shared/repositories/BaseRepository.js';
import type {
  DeliveryStatus,
  PaginatedResult,
  PaginationParams,
} from '../../../shared/types/domain.js';

export interface ParcelListFilter {
  userId: string;
  status?: DeliveryStatus;
  search?: string; // matches trackingNumber or recipientName/address
}

export class ParcelRepository extends BaseRepository<ParcelDoc> {
  constructor() {
    super(ParcelModel);
  }

  async create(doc: Partial<ParcelDoc>): Promise<ParcelDoc> {
    return ParcelModel.create(doc);
  }

  async listForUser(
    filter: ParcelListFilter,
    pagination: PaginationParams
  ): Promise<PaginatedResult<ParcelDoc>> {
    const query: FilterQuery<ParcelDoc> = { userId: filter.userId };
    if (filter.status) query.deliveryStatus = filter.status;
    if (filter.search) {
      const re = new RegExp(escapeRegex(filter.search), 'i');
      query.$or = [
        { trackingNumber: re },
        { recipientName: re },
        { address: re },
      ];
    }
    return this.paginate(query, pagination, { createdAt: -1 });
  }

  findByTrackingNumberForUser(
    userId: string,
    trackingNumber: string
  ): Promise<ParcelDoc | null> {
    return ParcelModel.findOne({ userId, trackingNumber }).exec();
  }

  findManyByIdsForUser(userId: string, ids: string[]): Promise<ParcelDoc[]> {
    return ParcelModel.find({ userId, _id: { $in: ids } }).exec();
  }

  countTodayForUser(userId: string, isoDay: string): Promise<number> {
    const dayStart = new Date(`${isoDay}T00:00:00.000Z`);
    const dayEnd = new Date(`${isoDay}T23:59:59.999Z`);
    return ParcelModel.countDocuments({
      userId,
      createdAt: { $gte: dayStart, $lte: dayEnd },
    }).exec();
  }
}

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const parcelRepository = new ParcelRepository();
