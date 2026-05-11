import { RouteModel, type RouteDoc } from '../route.model.js';
import { BaseRepository } from '../../../shared/repositories/BaseRepository.js';
import type { PaginatedResult, PaginationParams } from '../../../shared/types/domain.js';

export class RouteRepository extends BaseRepository<RouteDoc> {
  constructor() {
    super(RouteModel);
  }

  async create(doc: Partial<RouteDoc>): Promise<RouteDoc> {
    return RouteModel.create(doc);
  }

  findLatestByUserAndSignature(
    userId: string,
    signature: string
  ): Promise<RouteDoc | null> {
    return RouteModel.findOne({ userId, signature }).sort({ createdAt: -1 }).exec();
  }

  listForUser(userId: string, pagination: PaginationParams): Promise<PaginatedResult<RouteDoc>> {
    return this.paginate({ userId }, pagination, { createdAt: -1 });
  }
}

export const routeRepository = new RouteRepository();
