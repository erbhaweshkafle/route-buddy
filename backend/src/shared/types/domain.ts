/**
 * Cross-module domain types. Enums kept as string unions so they
 * serialize cleanly and don't require runtime enum objects.
 */

export type UserRole = 'driver' | 'admin';

export type SubscriptionPlan = 'free' | 'premium';

export type SubscriptionStatus =
  | 'inactive'  // never subscribed, no active trial
  | 'trialing'  // in the 7-day premium trial
  | 'active'    // paid premium, period not expired
  | 'past_due'  // payment failed, within grace
  | 'canceled'  // user canceled; may retain access until period end
  | 'expired';  // fully lapsed

export type DeliveryStatus =
  | 'pending'
  | 'out_for_delivery'
  | 'delivered'
  | 'failed'
  | 'returned';

export type BarcodeType =
  | 'CODE_128'
  | 'CODE_39'
  | 'EAN_13'
  | 'UPC_A'
  | 'QR_CODE'
  | 'DATA_MATRIX'
  | 'PDF_417'
  | 'UNKNOWN';

export type ScanType = 'barcode' | 'qr' | 'manual' | 'image';

export type ScanResult = 'success' | 'failed' | 'duplicate';

export type PaymentProvider = 'stripe' | 'manual';

// Shared pagination shape for list endpoints.
export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

// Geo coordinate. Stored as [lng, lat] in Mongo (GeoJSON convention).
export interface LngLat {
  lng: number;
  lat: number;
}

// Authenticated request principal — attached by auth middleware.
export interface AuthPrincipal {
  userId: string;
  role: UserRole;
  plan: SubscriptionPlan;
  sessionId: string; // refresh token family id
}
