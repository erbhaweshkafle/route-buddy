import { apiGet } from './client';

export interface ActivityLog {
  id: string;
  user_id: string | null;
  action: string;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

export interface ListLogsPage {
  items: ActivityLog[];
  page: number;
  limit: number;
  total: number;
}

export const logsApi = {
  list(params: { page?: number; limit?: number; action?: string; userId?: string } = {}): Promise<ListLogsPage> {
    const q = new URLSearchParams();
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    if (params.action) q.set('action', params.action);
    if (params.userId) q.set('userId', params.userId);
    const qs = q.toString();
    return apiGet<ListLogsPage>(`/admin/logs${qs ? `?${qs}` : ''}`);
  },
};
