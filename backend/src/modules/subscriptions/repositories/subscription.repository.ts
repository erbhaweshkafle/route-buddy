import { SubscriptionModel, type SubscriptionDoc } from '../subscription.model.js';
import { BaseRepository } from '../../../shared/repositories/BaseRepository.js';
import type { PaginatedResult, PaginationParams } from '../../../shared/types/domain.js';

export class SubscriptionRepository extends BaseRepository<SubscriptionDoc> {
  constructor() {
    super(SubscriptionModel);
  }

  async create(doc: Partial<SubscriptionDoc>): Promise<SubscriptionDoc> {
    return SubscriptionModel.create(doc);
  }

  findByProviderSubscriptionId(id: string): Promise<SubscriptionDoc | null> {
    return SubscriptionModel.findOne({ providerSubscriptionId: id }).exec();
  }

  listForUser(
    userId: string,
    pagination: PaginationParams
  ): Promise<PaginatedResult<SubscriptionDoc>> {
    return this.paginate({ userId }, pagination, { createdAt: -1 });
  }
}

export const subscriptionRepository = new SubscriptionRepository();
