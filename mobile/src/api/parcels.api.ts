import type {
  CreateParcelRequest,
  ListParcelsQuery,
  ParcelListResponse,
  ParcelResponse,
  UpdateParcelRequest,
} from '@route-buddy/contracts';
import { apiDelete, apiGet, apiPost, apiPut } from './client.js';

function qs(q?: ListParcelsQuery): string {
  if (!q) return '';
  const parts: string[] = [];
  if (q.page) parts.push(`page=${encodeURIComponent(q.page)}`);
  if (q.limit) parts.push(`limit=${encodeURIComponent(q.limit)}`);
  if (q.status) parts.push(`status=${encodeURIComponent(q.status)}`);
  if (q.search) parts.push(`search=${encodeURIComponent(q.search)}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

export const parcelsApi = {
  list(query?: ListParcelsQuery): Promise<ParcelListResponse> {
    return apiGet<ParcelListResponse>(`/parcels${qs(query)}`);
  },
  get(id: string): Promise<ParcelResponse> {
    return apiGet<ParcelResponse>(`/parcels/${id}`);
  },
  create(body: CreateParcelRequest): Promise<ParcelResponse> {
    return apiPost<ParcelResponse>('/parcels', body);
  },
  update(id: string, patch: UpdateParcelRequest): Promise<ParcelResponse> {
    return apiPut<ParcelResponse>(`/parcels/${id}`, patch);
  },
  remove(id: string): Promise<{ id: string }> {
    return apiDelete<{ id: string }>(`/parcels/${id}`);
  },
};
