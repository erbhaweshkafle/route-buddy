import type { PublicUser } from '@route-buddy/contracts';
import { apiGet, apiPost } from './client';

export interface ListUsersPage {
  items: PublicUser[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export const usersApi = {
  list(params: { page?: number; limit?: number; search?: string; plan?: 'free' | 'premium' } = {}): Promise<ListUsersPage> {
    const q = new URLSearchParams();
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    if (params.search) q.set('search', params.search);
    if (params.plan) q.set('plan', params.plan);
    const qs = q.toString();
    return apiGet<ListUsersPage>(`/admin/users${qs ? `?${qs}` : ''}`);
  },
  disable(id: string): Promise<{ user: PublicUser }> {
    return apiPost<{ user: PublicUser }>(`/admin/users/${id}/disable`);
  },
  enable(id: string): Promise<{ user: PublicUser }> {
    return apiPost<{ user: PublicUser }>(`/admin/users/${id}/enable`);
  },
};
