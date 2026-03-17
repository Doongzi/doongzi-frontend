import { apiClient } from './index';
import type { ApiEnvelope, ValidateNestAddressData, ValidateNestAddressRequest } from '../types';

const unwrapRequiredResponseData = <T>(response: ApiEnvelope<T>) => {
  if (response.data === null) {
    throw new Error('API response data is missing.');
  }

  return response.data;
};

export const nestAddressAPI = {
  validate: async (payload: ValidateNestAddressRequest): Promise<ValidateNestAddressData> => {
    const response = await apiClient.post<ApiEnvelope<ValidateNestAddressData>>(
      '/nests/address/validate',
      payload
    );

    return unwrapRequiredResponseData(response.data);
  },
};
