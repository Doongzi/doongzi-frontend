import { apiClient } from './index';
import type { ApiEnvelope, UpdateMeRequest, UserProfile } from '../types';

const unwrapRequiredResponseData = <T>(response: ApiEnvelope<T>) => {
  if (response.data === null) {
    throw new Error('API response data is missing.');
  }

  return response.data;
};

export const usersAPI = {
  getMe: async (): Promise<UserProfile> => {
    const response = await apiClient.get<ApiEnvelope<UserProfile>>('/users/me');
    return unwrapRequiredResponseData(response.data);
  },

  updateMe: async (payload: UpdateMeRequest): Promise<UserProfile> => {
    const response = await apiClient.patch<ApiEnvelope<UserProfile>>('/users/me', payload);
    return unwrapRequiredResponseData(response.data);
  },
};
