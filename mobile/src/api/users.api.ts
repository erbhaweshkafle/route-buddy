import type { UpdateProfileRequest, UserResponse } from '@route-buddy/contracts';
import { apiGet, apiPut } from './client.js';

export const usersApi = {
  getProfile(): Promise<UserResponse> {
    return apiGet<UserResponse>('/users/profile');
  },
  updateProfile(patch: UpdateProfileRequest): Promise<UserResponse> {
    return apiPut<UserResponse>('/users/profile', patch);
  },
};
