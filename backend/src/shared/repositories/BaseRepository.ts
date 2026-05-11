import type { FilterQuery, Model, SortOrder, UpdateQuery } from 'mongoose';
import { isValidObjectId } from 'mongoose';
import type { PaginatedResult, PaginationParams } from '../types/domain.js';

/**
 * Thin generic base for Mongo repositories.
 *
 * Concrete repos extend this and expose *domain-shaped* methods
 * (findByEmail, incrementParcelCount, etc.) — never raw mongoose filters.
 * Services only ever call those domain methods.
 *
 * Implementation note: the stored `model` is typed as Model<any> so any
 * schema fits. The public method signatures are fully typed via TDoc,
 * so the loose `any` stays contained inside this class.
 */
export abstract class BaseRepository<TDoc> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  protected readonly model: Model<any>;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(model: Model<any>) {
    this.model = model;
  }

  async findById(id: string): Promise<TDoc | null> {
    if (!isValidObjectId(id)) return null;
    return this.model.findById(id).exec() as Promise<TDoc | null>;
  }

  async deleteById(id: string): Promise<boolean> {
    if (!isValidObjectId(id)) return false;
    const res = await this.model.deleteOne({ _id: id }).exec();
    return res.deletedCount === 1;
  }

  async updateById(id: string, patch: UpdateQuery<TDoc>): Promise<TDoc | null> {
    if (!isValidObjectId(id)) return null;
    return this.model
      .findByIdAndUpdate(id, patch, { new: true, runValidators: true })
      .exec() as Promise<TDoc | null>;
  }

  async paginate(
    filter: FilterQuery<TDoc>,
    { page, limit }: PaginationParams,
    sort: Record<string, SortOrder> = { createdAt: -1 }
  ): Promise<PaginatedResult<TDoc>> {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.model.find(filter).sort(sort).skip(skip).limit(limit).exec() as Promise<TDoc[]>,
      this.model.countDocuments(filter).exec(),
    ]);
    return {
      items,
      page,
      limit,
      total,
      hasMore: skip + items.length < total,
    };
  }
}
