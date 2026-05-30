export interface Address {
  street: string;
  city: string;
  state: string;
  zip: string;
}

export interface GeocodedAddress extends Address {
  lat: number | null;
  lng: number | null;
  geocodeStatus: 'pending' | 'success' | 'failed';
  geocodedAt: Date | null;
}

export interface CarrierInfo {
  carrier: string;
  format: string;
  confidence: number;
}

export interface NormalizedAddress {
  street: string;
  city: string;
  state: string;
  zip: string;
}

export interface GeocodingResult {
  lat: number;
  lng: number;
}

export interface GeocodingProvider {
  geocode(address: string): Promise<GeocodingResult>;
}

export interface ParcelDocument {
  trackingNumber: string;
  carrier: string;
  status: string;
  address: GeocodedAddress;
  seed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserDocument {
  phone: string;
  name: string;
  email: string;
  role: 'driver' | 'admin';
  seed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SubscriptionDocument {
  userId: string;
  plan: string;
  status: string;
  seed: boolean;
  createdAt: Date;
  updatedAt: Date;
}
