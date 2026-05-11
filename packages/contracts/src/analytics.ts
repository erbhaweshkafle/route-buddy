import { z } from 'zod';

export const TrackEventRequestSchema = z.object({
  eventType: z.string().trim().min(1).max(80),
  eventData: z.record(z.string(), z.unknown()).optional(),
});
export type TrackEventRequest = z.infer<typeof TrackEventRequestSchema>;

export const TrackEventResponseSchema = z.object({
  accepted: z.boolean(),
});
export type TrackEventResponse = z.infer<typeof TrackEventResponseSchema>;
