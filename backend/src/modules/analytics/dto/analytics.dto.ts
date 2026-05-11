import { z } from 'zod';

export const TrackEventDto = z.object({
  eventType: z.string().trim().min(1).max(80),
  eventData: z.record(z.string(), z.unknown()).optional(),
});
