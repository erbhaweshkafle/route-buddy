import type { Ad, CreateAdRequest, UpdateAdRequest } from '@route-buddy/contracts';
import { apiDelete, apiGet, apiPost, apiPut } from './client';

export interface ListAdsPage {
  items: Ad[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export const adsApi = {
  list(params: { page?: number; limit?: number } = {}): Promise<ListAdsPage> {
    const q = new URLSearchParams();
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return apiGet<ListAdsPage>(`/admin/ads${qs ? `?${qs}` : ''}`);
  },
  create(body: CreateAdRequest): Promise<{ ad: Ad }> {
    return apiPost<{ ad: Ad }>('/admin/ads', body);
  },
  update(id: string, patch: UpdateAdRequest): Promise<{ ad: Ad }> {
    return apiPut<{ ad: Ad }>(`/admin/ads/${id}`, patch);
  },
  remove(id: string): Promise<{ id: string }> {
    return apiDelete<{ id: string }>(`/admin/ads/${id}`);
  },
};
