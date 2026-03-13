import { apiClient } from './index';
import type { ApiEnvelope } from '../types/common';
import type {
  AnalysisDocumentType,
  IssuanceData,
  IssuanceStatusData,
} from '../types/analysis';

const DEFAULT_ISSUANCE_POLL_INTERVAL_MS = 2000;
const DEFAULT_ISSUANCE_MAX_ATTEMPTS = 15;

const unwrapResponseData = <T>(response: ApiEnvelope<T>) => {
  if (response.data === null) {
    throw new Error('API response data is missing.');
  }

  return response.data;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const createIssuancePath = (nestId: string, documentType: AnalysisDocumentType) =>
  `/nests/${nestId}/analysis/${documentType}/issue`;

export type AnalysisIssuancePollOptions = {
  intervalMs?: number;
  maxAttempts?: number;
  shouldContinue?: () => boolean;
  onStatus?: (status: IssuanceStatusData) => void;
};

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

export const pollIssuanceUntilSettled = async (
  nestId: string,
  documentType: AnalysisDocumentType,
  taskId: string,
  options: AnalysisIssuancePollOptions = {},
): Promise<IssuanceStatusData | null> => {
  const intervalMs = options.intervalMs ?? DEFAULT_ISSUANCE_POLL_INTERVAL_MS;
  const maxAttempts = options.maxAttempts ?? DEFAULT_ISSUANCE_MAX_ATTEMPTS;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (options.shouldContinue && !options.shouldContinue()) {
      return null;
    }

    const status = await analysisAPI.getIssuanceStatus(nestId, documentType, taskId);
    options.onStatus?.(status);

    if (status.status === 'SUCCESS' || status.status === 'FAILED') {
      return status;
    }

    await wait(intervalMs);
  }

  return null;
};
