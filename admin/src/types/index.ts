export interface User {
  phone: string;
  name: string;
  email: string;
  role: 'driver' | 'admin';
  seed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GeocodedAddress {
  street: string;
  city: string;
  state: string;
  zip: string;
  lat: number | null;
  lng: number | null;
  geocodeStatus: 'pending' | 'success' | 'failed';
  geocodedAt: string | null;
}

export interface Parcel {
  trackingNumber: string;
  carrier: string;
  status: string;
  address: GeocodedAddress;
  seed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Subscription {
  userId: string;
  plan: string;
  status: string;
  seed: boolean;
  createdAt: string;
  updatedAt: string;
}
