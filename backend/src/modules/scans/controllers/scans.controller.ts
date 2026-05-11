import type { Response } from 'express';
import { CreateScanDto, ListScansQuery } from '../dto/scan.dto.js';
import { scanRepository } from '../repositories/scan.repository.js';
import { ok } from '../../../utils/response.js';
import type { AuthedRequest } from '../../../middleware/requireAuth.js';

export const scansController = {
  async create(req: AuthedRequest, res: Response) {
    const input = CreateScanDto.parse(req.body);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const doc = await scanRepository.create({ ...input, userId: req.auth!.userId } as any);
    return ok(res, { scan: doc.toJSON() }, 'Scan recorded', 201);
  },

  async list(req: AuthedRequest, res: Response) {
    const { page, limit } = ListScansQuery.parse(req.query);
    const result = await scanRepository.listForUser(req.auth!.userId, { page, limit });
    return ok(
      res,
      {
        items: result.items.map((s) => s.toJSON()),
        page: result.page,
        limit: result.limit,
        total: result.total,
        hasMore: result.hasMore,
      },
      'Scans'
    );
  },
};
