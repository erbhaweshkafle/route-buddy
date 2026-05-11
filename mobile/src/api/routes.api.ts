import type { GenerateRouteRequest, RouteResponse } from '@route-buddy/contracts';
import { apiGet, apiPost } from './client.js';

export const routesApi = {
  generate(body: GenerateRouteRequest): Promise<RouteResponse> {
    return apiPost<RouteResponse>('/routes/generate', body);
  },
  get(id: string): Promise<RouteResponse> {
    return apiGet<RouteResponse>(`/routes/${id}`);
  },
};
