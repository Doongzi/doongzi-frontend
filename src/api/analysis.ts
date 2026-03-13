import { apiClient } from './index';
import type { ApiEnvelope } from '../types/common';
import type {
  AnalysisDocumentType,
  IssuanceData,
  IssuanceStatusData,
} from '../types/analysis';

const unwrapResponseData = <T>(response: ApiEnvelope<T>) => {
  if (response.data === null) {
    throw new Error('API response data is missing.');
  }

  return response.data;
};

const createIssuancePath = (nestId: string, documentType: AnalysisDocumentType) =>
  `/nests/${nestId}/analysis/${documentType}/issue`;

export const analysisAPI = {
  requestIssuance: async (
    nestId: string,
    documentType: AnalysisDocumentType,
  ): Promise<IssuanceData> => {
    const response = await apiClient.post<ApiEnvelope<IssuanceData>>(
      createIssuancePath(nestId, documentType),
      null,
    );

    return unwrapResponseData(response.data);
  },

  getIssuanceStatus: async (
    nestId: string,
    documentType: AnalysisDocumentType,
    taskId: string,
  ): Promise<IssuanceStatusData> => {
    const response = await apiClient.get<ApiEnvelope<IssuanceStatusData>>(
      `${createIssuancePath(nestId, documentType)}/${taskId}`,
    );

    return unwrapResponseData(response.data);
  },

  requestRegistryIssuance: async (nestId: string) =>
    analysisAPI.requestIssuance(nestId, 'registry'),

  getRegistryIssuanceStatus: async (nestId: string, taskId: string) =>
    analysisAPI.getIssuanceStatus(nestId, 'registry', taskId),

  requestLedgerIssuance: async (nestId: string) =>
    analysisAPI.requestIssuance(nestId, 'ledger'),

  getLedgerIssuanceStatus: async (nestId: string, taskId: string) =>
    analysisAPI.getIssuanceStatus(nestId, 'ledger', taskId),
};
