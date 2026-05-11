import { apiGet } from './client';

export interface AnalyticsSummary {
  kpis: {
    totalUsers: number;
    premiumUsers: number;
    freeUsers: number;
    totalParcels: number;
    parcelsLast7Days: number;
    activeSubscriptions: number;
    trialingSubscriptions: number;
    mrrUsd: number;
  };
  parcelsByStatus: Record<string, number>;
  series: {
    eventType: string;
    days: number;
    points: Array<{ day: string; count: number }>;
  };
}

export const analyticsApi = {
  summary(params: { eventType?: string; days?: number } = {}): Promise<AnalyticsSummary> {
    const q = new URLSearchParams();
    if (params.eventType) q.set('eventType', params.eventType);
    if (params.days) q.set('days', String(params.days));
    const qs = q.toString();
    return apiGet<AnalyticsSummary>(`/admin/analytics${qs ? `?${qs}` : ''}`);
  },
};
