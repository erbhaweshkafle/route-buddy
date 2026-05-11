import { userRepository } from '../../users/repositories/user.repository.js';
import { subscriptionRepository } from '../repositories/subscription.repository.js';
import { stripeProvider } from './stripe.provider.js';
import {
  ConflictError,
  NotFoundError,
} from '../../../shared/exceptions/AppError.js';
import {
  PREMIUM_PRICE_CENTS,
  PREMIUM_PRICE_USD,
  PREMIUM_TRIAL_DAYS,
} from '../../../shared/constants/domain.js';
import type { SubscriptionPlan, SubscriptionStatus } from '../../../shared/types/domain.js';
import type { UserDoc } from '../../users/user.model.js';

/**
 * Subscription orchestration.
 * Trial, upgrade, and Stripe webhook reconciliation all live here.
 * The user doc carries the *current effective* plan/status (denormalized)
 * so auth middleware reads it in one query.
 */

export const SUBSCRIPTION_PLANS = [
  {
    id: 'free' as const,
    name: 'Free',
    priceUsd: 0,
    features: [
      '13 parcels per day',
      'Banner + startup ads',
      'Community support',
    ],
  },
  {
    id: 'premium' as const,
    name: 'Premium',
    priceUsd: PREMIUM_PRICE_USD,
    priceCents: PREMIUM_PRICE_CENTS,
    features: [
      'Unlimited parcel scans',
      'No ads',
      `${PREMIUM_TRIAL_DAYS}-day free trial`,
      'Priority support',
    ],
  },
];

function trialWindow(): { start: Date; end: Date } {
  const start = new Date();
  const end = new Date(start.getTime() + PREMIUM_TRIAL_DAYS * 86400_000);
  return { start, end };
}

function isAccessExpired(user: UserDoc): boolean {
  if (user.subscriptionStatus === 'trialing' && user.trialEndDate) {
    return user.trialEndDate.getTime() < Date.now();
  }
  return false;
}

export const subscriptionService = {
  plans: SUBSCRIPTION_PLANS,

  /**
   * Effective plan considering lapsed trials etc.
   * Pure read — safe to call from anywhere.
   */
  async getEffectivePlan(userId: string): Promise<SubscriptionPlan> {
    const user = await userRepository.findById(userId);
    if (!user) throw new NotFoundError('User not found');

    if (user.subscriptionPlan === 'premium') {
      if (isAccessExpired(user)) {
        await userRepository.setSubscription(userId, {
          plan: 'free',
          status: 'expired',
        });
        return 'free';
      }
      return 'premium';
    }
    return 'free';
  },

  async startTrial(userId: string): Promise<UserDoc> {
    const user = await userRepository.findById(userId);
    if (!user) throw new NotFoundError('User not found');
    if (user.subscriptionPlan === 'premium') {
      throw new ConflictError('Already on premium');
    }
    if (user.trialStartDate) {
      throw new ConflictError('Trial already used');
    }
    const { start, end } = trialWindow();
    const updated = await userRepository.setSubscription(userId, {
      plan: 'premium',
      status: 'trialing',
      trialStartDate: start,
      trialEndDate: end,
    });
    if (!updated) throw new NotFoundError('User not found');
    await subscriptionRepository.create({
      userId: updated._id,
      plan: 'premium',
      paymentProvider: 'manual',
      amount: 0,
      currency: 'USD',
      status: 'trialing',
      startedAt: start,
      expiresAt: end,
    });
    return updated;
  },

  async upgradeToPremium(
    userId: string,
    opts: { paymentMethodId?: string }
  ): Promise<{ user: UserDoc; clientActionRequired: boolean }> {
    const user = await userRepository.findById(userId);
    if (!user) throw new NotFoundError('User not found');
    if (user.subscriptionPlan === 'premium' && user.subscriptionStatus === 'active') {
      throw new ConflictError('Already on active premium plan');
    }

    // Get or create the Stripe customer
    let customerId: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const userWithCustomer = user as any;
    if (userWithCustomer.stripeCustomerId) {
      customerId = userWithCustomer.stripeCustomerId as string;
    } else {
      const metadata: Record<string, string> = { userId };
      const input: Parameters<typeof stripeProvider.getOrCreateCustomer>[0] = { metadata };
      if (user.email) input.email = user.email;
      if (user.fullName) input.name = user.fullName;
      customerId = await stripeProvider.getOrCreateCustomer(input);
    }

    const subOptions: Parameters<typeof stripeProvider.createSubscription>[0] = { customerId };
    if (opts.paymentMethodId) subOptions.paymentMethodId = opts.paymentMethodId;
    const providerSub = await stripeProvider.createSubscription(subOptions);

    const status: SubscriptionStatus =
      providerSub.status === 'active'
        ? 'active'
        : providerSub.status === 'trialing'
          ? 'trialing'
          : providerSub.status === 'past_due'
            ? 'past_due'
            : providerSub.status === 'canceled'
              ? 'canceled'
              : 'inactive';

    const updated = await userRepository.setSubscription(userId, {
      plan: status === 'active' || status === 'trialing' ? 'premium' : user.subscriptionPlan as SubscriptionPlan,
      status,
      stripeCustomerId: customerId,
    });
    if (!updated) throw new NotFoundError('User not found');

    await subscriptionRepository.create({
      userId: updated._id,
      plan: 'premium',
      paymentProvider: 'stripe',
      providerCustomerId: customerId,
      providerSubscriptionId: providerSub.id,
      amount: PREMIUM_PRICE_CENTS,
      currency: 'USD',
      status,
      startedAt: new Date(),
      expiresAt: providerSub.currentPeriodEnd,
    });

    return {
      user: updated,
      clientActionRequired: status !== 'active' && status !== 'trialing',
    };
  },

  listPlans() {
    return SUBSCRIPTION_PLANS;
  },

  async handleWebhook(rawBody: Buffer, signature: string | string[] | undefined) {
    const event = stripeProvider.verifyWebhook(rawBody, signature);
    // Minimal MVP reconciliation: subscription status updates.
    // Full Stripe event coverage (invoice.paid, invoice.failed, etc.) will
    // extend this switch later. We never throw on unknown events — Stripe
    // will retry, and we 200 for ignored types.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const eType = (event as any).type as string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const eData = ((event as any).data?.object ?? {}) as Record<string, unknown>;
    const customerId = (eData.customer as string) ?? undefined;
    if (!customerId) return { handled: false, reason: 'no_customer' };

    const user = await userRepository.findByStripeCustomerId(customerId);
    if (!user) return { handled: false, reason: 'user_not_found' };

    if (eType === 'customer.subscription.updated' || eType === 'customer.subscription.created') {
      const rawStatus = eData.status as SubscriptionStatus;
      const mappedStatus: SubscriptionStatus =
        rawStatus === 'active'
          ? 'active'
          : rawStatus === 'trialing'
            ? 'trialing'
            : rawStatus === 'past_due'
              ? 'past_due'
              : rawStatus === 'canceled'
                ? 'canceled'
                : 'inactive';
      await userRepository.setSubscription(String(user._id), {
        plan: mappedStatus === 'active' || mappedStatus === 'trialing' ? 'premium' : 'free',
        status: mappedStatus,
      });
    } else if (eType === 'customer.subscription.deleted') {
      await userRepository.setSubscription(String(user._id), {
        plan: 'free',
        status: 'canceled',
      });
    } else {
      return { handled: false, reason: 'ignored_event', type: eType };
    }

    // If we have the sub row, keep its status aligned.
    if (typeof eData.id === 'string') {
      const existing = await subscriptionRepository.findByProviderSubscriptionId(eData.id);
      if (existing) {
        await subscriptionRepository.updateById(String(existing._id), {
          $set: { status: eData.status as SubscriptionStatus },
        });
      }
    }

    return { handled: true, type: eType };
  },
};
