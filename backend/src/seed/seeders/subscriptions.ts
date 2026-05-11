import { SubscriptionModel } from '../../modules/subscriptions/subscription.model.js';
import type { UserDoc } from '../../modules/users/user.model.js';
import { PREMIUM_PRICE_CENTS } from '../../shared/constants/domain.js';
import { logger } from '../../utils/logger.js';
import type { makeRng } from '../rng.js';

/**
 * Creates a subscription record for every non-inactive user. This mirrors
 * what the real upgrade / startTrial flows do, so the admin panel's
 * Subscriptions page shows realistic rows the moment it loads.
 *
 * Idempotent: if a subscription already exists for a user, skip them.
 */
export async function seedSubscriptions(
  _rng: ReturnType<typeof makeRng>,
  drivers: UserDoc[]
): Promise<{ createdCount: number }> {
  let created = 0;

  for (const user of drivers) {
    if (user.subscriptionStatus === 'inactive') continue;

    const existing = await SubscriptionModel.findOne({ userId: user._id }).exec();
    if (existing) continue;

    const startedAt = user.trialStartDate ?? user.createdAt ?? new Date();
    const expiresAt =
      user.subscriptionStatus === 'trialing' && user.trialEndDate
        ? user.trialEndDate
        : new Date(startedAt.getTime() + 30 * 86_400_000);

    await SubscriptionModel.create({
      userId: user._id,
      plan: user.subscriptionPlan,
      paymentProvider: user.subscriptionStatus === 'trialing' ? 'manual' : 'stripe',
      providerCustomerId: `stub_cus_seed_${String(user._id).slice(-8)}`,
      providerSubscriptionId: `stub_sub_seed_${String(user._id).slice(-8)}`,
      amount: user.subscriptionPlan === 'premium' ? PREMIUM_PRICE_CENTS : 0,
      currency: 'USD',
      status: user.subscriptionStatus,
      startedAt,
      expiresAt,
    });
    created++;
  }

  logger.info(`[seed] subscriptions: created ${created}`);
  return { createdCount: created };
}
