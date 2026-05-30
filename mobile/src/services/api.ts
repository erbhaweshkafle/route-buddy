import axios from 'axios';
import type { Parcel } from '../types';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

const client = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export async function getParcels(): Promise<Parcel[]> {
  const response = await client.get<Parcel[]>('/parcels');
  return response.data;
}

export async function refreshGeocode(
  id: string,
  address: string
): Promise<Parcel> {
  const response = await client.post<Parcel>(`/parcels/${id}/refreshGeocode`, {
    address,
  });
  return response.data;
}

export async function createParcel(data: {
  trackingNumber: string;
  address: { street: string; city: string; state: string; zip: string };
}): Promise<Parcel> {
  const response = await client.post<Parcel>('/parcels', data);
  return response.data;
}
