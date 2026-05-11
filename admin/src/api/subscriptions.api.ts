import type { SubscriptionPlan, SubscriptionStatus } from '@route-buddy/contracts';
import { apiGet } from './client';

export interface AdminSubscription {
  id: string;
  plan: SubscriptionPlan;
  paymentProvider: string;
  providerCustomerId?: string;
  providerSubscriptionId?: string;
  amount: number;
  currency: string;
  status: SubscriptionStatus;
  startedAt: string;
  expiresAt?: string;
  user: { id: string; fullName?: string; email?: string } | null;
}

export interface ListSubscriptionsPage {
  items: AdminSubscription[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export const subscriptionsApi = {
  list(params: { page?: number; limit?: number; status?: SubscriptionStatus } = {}): Promise<ListSubscriptionsPage> {
    const q = new URLSearchParams();
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    if (params.status) q.set('status', params.status);
    const qs = q.toString();
    return apiGet<ListSubscriptionsPage>(`/admin/subscriptions${qs ? `?${qs}` : ''}`);
  },
};
