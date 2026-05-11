import { z } from 'zod';

export const UpgradeSubscriptionDto = z.object({
  plan: z.literal('premium'),
  // Stripe payment method id OR a checkout session flow trigger.
  // For MVP we support payment_method_id coming back from Stripe PaymentSheet.
  paymentMethodId: z.string().min(1).max(200).optional(),
});

export type UpgradeSubscriptionInput = z.infer<typeof UpgradeSubscriptionDto>;

export const StartTrialDto = z.object({});
