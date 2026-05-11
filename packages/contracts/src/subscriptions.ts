import { z } from 'zod';
import { PublicUserSchema } from './domain.js';

export const SubscriptionPlanInfoSchema = z.object({
  id: z.enum(['free', 'premium']),
  name: z.string(),
  priceUsd: z.number().nonnegative(),
  priceCents: z.number().nonnegative().optional(),
  features: z.array(z.string()),
});
export type SubscriptionPlanInfo = z.infer<typeof SubscriptionPlanInfoSchema>;

export const UpgradeSubscriptionRequestSchema = z.object({
  plan: z.literal('premium'),
  paymentMethodId: z.string().min(1).max(200).optional(),
});
export type UpgradeSubscriptionRequest = z.infer<typeof UpgradeSubscriptionRequestSchema>;

export const UpgradeSubscriptionResponseSchema = z.object({
  user: PublicUserSchema,
  clientActionRequired: z.boolean(),
});
export type UpgradeSubscriptionResponse = z.infer<typeof UpgradeSubscriptionResponseSchema>;

export const ListPlansResponseSchema = z.object({
  plans: z.array(SubscriptionPlanInfoSchema),
});
export type ListPlansResponse = z.infer<typeof ListPlansResponseSchema>;
