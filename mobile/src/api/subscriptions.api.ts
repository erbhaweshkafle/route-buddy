import type {
  ListPlansResponse,
  UpgradeSubscriptionRequest,
  UpgradeSubscriptionResponse,
  UserResponse,
} from '@route-buddy/contracts';
import { apiGet, apiPost } from './client.js';

export const subscriptionsApi = {
  listPlans(): Promise<ListPlansResponse> {
    return apiGet<ListPlansResponse>('/subscriptions/plans');
  },
  upgrade(body: UpgradeSubscriptionRequest): Promise<UpgradeSubscriptionResponse> {
    return apiPost<UpgradeSubscriptionResponse>('/subscriptions/upgrade', body);
  },
  startTrial(): Promise<UserResponse> {
    return apiPost<UserResponse>('/subscriptions/trial', {});
  },
};
