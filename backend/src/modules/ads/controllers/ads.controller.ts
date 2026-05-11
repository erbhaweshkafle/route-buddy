import type { Response } from 'express';
import { AdIdParam, ListAdsPublicQuery } from '../dto/ad.dto.js';
import { adsService } from '../services/ads.service.js';
import { ok } from '../../../utils/response.js';
import type { AuthedRequest } from '../../../middleware/requireAuth.js';

export const adsController = {
  async listForUser(req: AuthedRequest, res: Response) {
    const { placement } = ListAdsPublicQuery.parse(req.query);
    const ads = await adsService.listForUser(req.auth!.userId, placement);
    return ok(res, { ads: ads.map((a) => a.toJSON()) }, 'Ads');
  },

  async trackImpression(req: AuthedRequest, res: Response) {
    const { id } = AdIdParam.parse(req.params);
    await adsService.trackImpression(id);
    return ok(res, { success: true }, 'Tracked');
  },

  async trackClick(req: AuthedRequest, res: Response) {
    const { id } = AdIdParam.parse(req.params);
    await adsService.trackClick(id);
    return ok(res, { success: true }, 'Tracked');
  },
};
