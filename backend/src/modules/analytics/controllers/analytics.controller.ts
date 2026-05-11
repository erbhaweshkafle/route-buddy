import type { Response } from 'express';
import { TrackEventDto } from '../dto/analytics.dto.js';
import { analyticsRepository } from '../repositories/analytics.repository.js';
import { ok } from '../../../utils/response.js';
import type { AuthedRequest } from '../../../middleware/requireAuth.js';

export const analyticsController = {
  async trackEvent(req: AuthedRequest, res: Response) {
    const input = TrackEventDto.parse(req.body);
    const data: Parameters<typeof analyticsRepository.insertEvent>[0] = {
      userId: req.auth!.userId,
      eventType: input.eventType,
    };
    if (input.eventData) data.eventData = input.eventData;
    await analyticsRepository.insertEvent(data);
    return ok(res, { accepted: true }, 'Event tracked', 202);
  },
};
