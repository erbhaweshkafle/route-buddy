export interface Address {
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
  _id: string;
  trackingNumber: string;
  carrier: string;
  status: string;
  address: Address;
  seed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CarrierInfo {
  carrier: string;
  format: string;
  confidence: number;
}
