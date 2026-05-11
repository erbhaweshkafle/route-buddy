import type { DeliveryStatus } from '@route-buddy/contracts';
import { apiGet } from './client';

export interface AdminParcel {
  id: string;
  trackingNumber?: string;
  courierName?: string;
  recipientName?: string;
  address: string;
  deliveryStatus: DeliveryStatus;
  createdAt: string;
  user: { id: string; fullName?: string; email?: string } | null;
}

export interface ListParcelsPage {
  items: AdminParcel[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export const parcelsApi = {
  list(params: { page?: number; limit?: number; status?: DeliveryStatus; search?: string } = {}): Promise<ListParcelsPage> {
    const q = new URLSearchParams();
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    if (params.status) q.set('status', params.status);
    if (params.search) q.set('search', params.search);
    const qs = q.toString();
    return apiGet<ListParcelsPage>(`/admin/parcels${qs ? `?${qs}` : ''}`);
  },
};
