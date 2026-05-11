import type { PaginatedResult, PaginationParams } from '../types/domain.js';

/**
 * Contract every Mongo repository implements. Controllers and services MUST
 * depend on this interface, never on mongoose directly.
 */
export interface IRepository<TDoc, TCreate, TUpdate> {
  create(input: TCreate): Promise<TDoc>;
  findById(id: string): Promise<TDoc | null>;
  update(id: string, patch: TUpdate): Promise<TDoc | null>;
  delete(id: string): Promise<boolean>;
  paginate(
    filter: Record<string, unknown>,
    params: PaginationParams,
    sort?: Record<string, 1 | -1>
  ): Promise<PaginatedResult<TDoc>>;
}
