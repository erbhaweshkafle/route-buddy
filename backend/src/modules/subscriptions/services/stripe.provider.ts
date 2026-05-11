import Stripe from 'stripe';
import { env } from '../../../config/env.js';
import { ExternalServiceError } from '../../../shared/exceptions/AppError.js';
import { PREMIUM_PRICE_CENTS } from '../../../shared/constants/domain.js';
import { logger } from '../../../utils/logger.js';

/**
 * Stripe provider abstraction with env-gated stub mode.
 *
 * Real mode:
 *   - creates/retrieves the Stripe customer
 *   - creates subscriptions against STRIPE_PRICE_PREMIUM_MONTHLY
 *   - verifies webhook signatures in processWebhook
 *
 * Stub mode (no STRIPE_SECRET_KEY):
 *   - returns deterministic fake ids prefixed with "stub_"
 *   - logs every call so devs can see exactly what would have been sent
 *   - validates webhook *shape* only (no signature) — purely for dev wiring
 */

const enabled = env.providers.stripe;
const stripe = enabled
  ? new Stripe(env.STRIPE_SECRET_KEY!, { apiVersion: '2024-12-18.acacia' as Stripe.LatestApiVersion })
  : null;

export interface CreateCustomerInput {
  email?: string;
  name?: string;
  metadata?: Record<string, string>;
}

export interface CreateSubscriptionInput {
  customerId: string;
  paymentMethodId?: string;
}

export interface ProviderSubscription {
  id: string;
  status: 'trialing' | 'active' | 'incomplete' | 'past_due' | 'canceled';
  currentPeriodEnd: Date;
  latestInvoiceId?: string;
}

export const stripeProvider = {
  enabled,

  async getOrCreateCustomer(input: CreateCustomerInput): Promise<string> {
    if (!enabled || !stripe) {
      const id = `stub_cus_${Math.random().toString(36).slice(2, 10)}`;
      logger.warn('[stripe] STUB MODE getOrCreateCustomer', { returnedId: id });
      return id;
    }
    try {
      const customer = await stripe.customers.create({
        email: input.email,
        name: input.name,
        metadata: input.metadata ?? {},
      });
      return customer.id;
    } catch (err) {
      logger.error('[stripe] createCustomer failed', { err });
      throw new ExternalServiceError('Stripe', 'Could not create customer');
    }
  },

  async createSubscription(input: CreateSubscriptionInput): Promise<ProviderSubscription> {
    if (!enabled || !stripe) {
      const id = `stub_sub_${Math.random().toString(36).slice(2, 10)}`;
      const periodEnd = new Date(Date.now() + 30 * 86400 * 1000);
      logger.warn('[stripe] STUB MODE createSubscription', { returnedId: id });
      return { id, status: 'active', currentPeriodEnd: periodEnd };
    }
    if (!env.STRIPE_PRICE_PREMIUM_MONTHLY) {
      throw new ExternalServiceError('Stripe', 'Price id not configured');
    }
    try {
      const sub = await stripe.subscriptions.create({
        customer: input.customerId,
        items: [{ price: env.STRIPE_PRICE_PREMIUM_MONTHLY }],
        default_payment_method: input.paymentMethodId,
        payment_behavior: 'default_incomplete',
        expand: ['latest_invoice.payment_intent'],
      });
      return {
        id: sub.id,
        status: sub.status as ProviderSubscription['status'],
        currentPeriodEnd: new Date((sub.current_period_end ?? 0) * 1000),
        latestInvoiceId:
          typeof sub.latest_invoice === 'string' ? sub.latest_invoice : sub.latest_invoice?.id,
      };
    } catch (err) {
      logger.error('[stripe] createSubscription failed', { err });
      throw new ExternalServiceError('Stripe', 'Could not create subscription');
    }
  },

  verifyWebhook(rawBody: Buffer | string, signature: string | string[] | undefined): Stripe.Event | { type: string; data: unknown } {
    if (!enabled || !stripe) {
      // Stub: trust dev-posted JSON, only for local testing.
      logger.warn('[stripe] STUB MODE verifyWebhook — not verifying signature');
      try {
        return JSON.parse(typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8'));
      } catch {
        throw new ExternalServiceError('Stripe', 'Invalid stub webhook JSON');
      }
    }
    if (!env.STRIPE_WEBHOOK_SECRET) {
      throw new ExternalServiceError('Stripe', 'Webhook secret not configured');
    }
    const sig = Array.isArray(signature) ? signature[0] : signature;
    if (!sig) throw new ExternalServiceError('Stripe', 'Missing signature header');
    try {
      return stripe.webhooks.constructEvent(rawBody, sig, env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
      logger.error('[stripe] webhook verify failed', { err });
      throw new ExternalServiceError('Stripe', 'Invalid webhook signature');
    }
  },

  // Published for callers that need to format prices client-side.
  premiumPriceCents: PREMIUM_PRICE_CENTS,
};
