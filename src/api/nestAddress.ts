import { apiClient } from './index';
import type {
  ApiEnvelope,
  NestResolveAreaData,
  NestResolveAreaRequest,
  ValidateNestAddressData,
  ValidateNestAddressRequest,
} from '../types';

const unwrapRequiredResponseData = <T>(response: ApiEnvelope<T>) => {
  if (response.data === null) {
    throw new Error('API response data is missing.');
  }

  return response.data;
};

const buildValidationPayload = (payload: ValidateNestAddressRequest): ValidateNestAddressRequest => {
  const searchAddress = payload.selectedAddress.roadAddress.trim() || payload.selectedAddress.address.trim();

  return {
    ...payload,
    selectedAddress: {
      ...payload.selectedAddress,
      // 백엔드는 `address`로 주소를 조회한 뒤 우편번호와 상세주소를 다시 검증한다.
      // `roadAddress`를 비워 보내면 첫 JUSO 후보와의 문자열 완전일치 비교만 피하고
      // 상세주소 검증 흐름은 그대로 유지할 수 있다.
      address: searchAddress,
      roadAddress: '',
    },
  };
};

export const nestAddressAPI = {
  validate: async (payload: ValidateNestAddressRequest): Promise<ValidateNestAddressData> => {
    const response = await apiClient.post<ApiEnvelope<ValidateNestAddressData>>(
      '/nests/validate-address',
      buildValidationPayload(payload)
    );

    return unwrapRequiredResponseData(response.data);
  },

  resolveArea: async (
    nestId: string,
    payload: NestResolveAreaRequest = {}
  ): Promise<NestResolveAreaData> => {
    const response = await apiClient.post<ApiEnvelope<NestResolveAreaData>>(
      `/nests/${nestId}/resolve-area`,
      { selectedDong: payload.selectedDong ?? null }
    );

    return unwrapRequiredResponseData(response.data);
  },
};
