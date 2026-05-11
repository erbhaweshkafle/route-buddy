import type { Response } from 'express';
import {
  CreateParcelDto,
  ListParcelsQuery,
  ParcelIdParam,
  UpdateParcelDto,
} from '../dto/parcel.dto.js';
import { parcelsService } from '../services/parcels.service.js';
import { ok } from '../../../utils/response.js';
import type { AuthedRequest } from '../../../middleware/requireAuth.js';

export const parcelsController = {
  async create(req: AuthedRequest, res: Response) {
    const input = CreateParcelDto.parse(req.body);
    const parcel = await parcelsService.create(req.auth!.userId, input);
    return ok(res, { parcel: parcel.toJSON() }, 'Parcel created', 201);
  },

  async list(req: AuthedRequest, res: Response) {
    const query = ListParcelsQuery.parse(req.query);
    const result = await parcelsService.list(req.auth!.userId, query);
    return ok(
      res,
      {
        items: result.items.map((p) => p.toJSON()),
        page: result.page,
        limit: result.limit,
        total: result.total,
        hasMore: result.hasMore,
      },
      'Parcels'
    );
  },

  async getById(req: AuthedRequest, res: Response) {
    const { id } = ParcelIdParam.parse(req.params);
    const parcel = await parcelsService.getById(req.auth!.userId, id);
    return ok(res, { parcel: parcel.toJSON() }, 'Parcel');
  },

  async update(req: AuthedRequest, res: Response) {
    const { id } = ParcelIdParam.parse(req.params);
    const patch = UpdateParcelDto.parse(req.body);
    const updated = await parcelsService.update(req.auth!.userId, id, patch);
    return ok(res, { parcel: updated.toJSON() }, 'Parcel updated');
  },

  async remove(req: AuthedRequest, res: Response) {
    const { id } = ParcelIdParam.parse(req.params);
    await parcelsService.remove(req.auth!.userId, id);
    return ok(res, { id }, 'Parcel deleted');
  },
};
