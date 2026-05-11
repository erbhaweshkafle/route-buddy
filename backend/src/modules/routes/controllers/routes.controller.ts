import type { Response } from 'express';
import { GenerateRouteDto, RouteIdParam } from '../dto/route.dto.js';
import { routesService } from '../services/routes.service.js';
import { ok } from '../../../utils/response.js';
import type { AuthedRequest } from '../../../middleware/requireAuth.js';

export const routesController = {
  async generate(req: AuthedRequest, res: Response) {
    const input = GenerateRouteDto.parse(req.body);
    const doc = await routesService.generate(req.auth!.userId, input);
    return ok(res, { route: doc.toJSON() }, 'Route generated', 201);
  },

  async getById(req: AuthedRequest, res: Response) {
    const { id } = RouteIdParam.parse(req.params);
    const doc = await routesService.getById(req.auth!.userId, id);
    return ok(res, { route: doc.toJSON() }, 'Route');
  },
};
