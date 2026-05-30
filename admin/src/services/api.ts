import axios from 'axios';
import type { User, Parcel, Subscription } from '../types';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000',
});

export function getUsers(source: string): Promise<User[]> {
  return api.get<User[]>(`/api/v1/users`, { params: { source } }).then((res) => res.data);
}

export function getParcels(source: string): Promise<Parcel[]> {
  return api.get<Parcel[]>(`/api/v1/parcels`, { params: { source } }).then((res) => res.data);
}

export function getSubscriptions(source: string): Promise<Subscription[]> {
  return api
    .get<Subscription[]>(`/api/v1/subscriptions`, { params: { source } })
    .then((res) => res.data);
}
