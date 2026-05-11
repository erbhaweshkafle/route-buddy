import { ScanModel, type ScanDoc } from '../scan.model.js';
import { BaseRepository } from '../../../shared/repositories/BaseRepository.js';
import type { PaginatedResult, PaginationParams } from '../../../shared/types/domain.js';

export class ScanRepository extends BaseRepository<ScanDoc> {
  constructor() {
    super(ScanModel);
  }

  async create(doc: Partial<ScanDoc>): Promise<ScanDoc> {
    return ScanModel.create(doc);
  }

  listForUser(userId: string, pagination: PaginationParams): Promise<PaginatedResult<ScanDoc>> {
    return this.paginate({ userId }, pagination, { createdAt: -1 });
  }
}

export const scanRepository = new ScanRepository();
