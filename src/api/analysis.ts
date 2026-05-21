import { apiClient } from './index';
import type { ApiEnvelope } from '../types/common';
import type {
  AnalysisDocumentType,
  ClauseTaskData,
  ClauseTaskStatusData,
  IssuanceData,
  IssuanceStatusData,
  LedgerAnalysisReadinessData,
  LlmReportData,
  ManualUploadCompleteData,
  ManualUploadPresignData,
  OcrStatusData,
  RegistryLlmReadinessData,
  RegistryReissueData,
  RegistryReissueReadinessData,
  RegistryReissueStatusData,
} from '../types/analysis';

const DEFAULT_ISSUANCE_POLL_INTERVAL_MS = 2000;
const DEFAULT_ISSUANCE_MAX_ATTEMPTS = 15;

const unwrapResponseData = <T>(response: ApiEnvelope<T>) => {
  if (response.data === null) {
    throw new Error('API response data is missing.');
  }

  return response.data;
};

const unwrapNullableResponseData = <T>(response: ApiEnvelope<T>) => response.data;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const createIssuancePath = (nestId: string, documentType: AnalysisDocumentType) =>
  `/nests/${nestId}/analysis/${documentType}/issue`;
const createClauseAnalysisPath = (nestId: string) => `/nests/${nestId}/analysis/clauses`;

export type AnalysisIssuancePollOptions = {
  intervalMs?: number;
  maxAttempts?: number;
  shouldContinue?: () => boolean;
  onStatus?: (status: IssuanceStatusData) => void;
};

export type RequestIssuanceOptions = {
  force?: boolean;
};

export type ClausePollOptions = {
  intervalMs?: number;
  maxAttempts?: number;
  shouldContinue?: () => boolean;
  onStatus?: (status: ClauseTaskStatusData) => void;
};

export type OcrPollOptions = {
  intervalMs?: number;
  maxAttempts?: number;
  shouldContinue?: () => boolean;
  onStatus?: (status: OcrStatusData) => void;
};

export type LedgerReadinessPollOptions = {
  intervalMs?: number;
  maxAttempts?: number;
  shouldContinue?: () => boolean;
  onStatus?: (status: LedgerAnalysisReadinessData) => void;
};

export type RegistryLlmAnalyzeOptions = {
  reissueTaskId?: string | null;
  sourceStatusId?: string | null;
};

export type LedgerAnalyzeOptions = {
  sourceStatusId?: string | null;
  useLlm?: boolean;
};

export type RegistryReissuePollOptions = {
  intervalMs?: number;
  maxAttempts?: number;
  shouldContinue?: () => boolean;
  onStatus?: (status: RegistryReissueStatusData) => void;
};

export const analysisAPI = {
  requestIssuance: async (
    nestId: string,
    documentType: AnalysisDocumentType,
    options: RequestIssuanceOptions = {},
  ): Promise<IssuanceData> => {
    const response = await apiClient.post<ApiEnvelope<IssuanceData>>(
      createIssuancePath(nestId, documentType),
      null,
      { params: options.force ? { force: true } : undefined },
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

  requestRegistryIssuance: async (nestId: string, options?: RequestIssuanceOptions) =>
    analysisAPI.requestIssuance(nestId, 'registry', options),

  getRegistryIssuanceStatus: async (nestId: string, taskId: string) =>
    analysisAPI.getIssuanceStatus(nestId, 'registry', taskId),

  requestLedgerIssuance: async (nestId: string, options?: RequestIssuanceOptions) =>
    analysisAPI.requestIssuance(nestId, 'ledger', options),

  getLedgerIssuanceStatus: async (nestId: string, taskId: string) =>
    analysisAPI.getIssuanceStatus(nestId, 'ledger', taskId),

  createManualUploadUrl: async (
    nestId: string,
    documentType: AnalysisDocumentType,
  ): Promise<ManualUploadPresignData> => {
    const response = await apiClient.post<ApiEnvelope<ManualUploadPresignData>>(
      `/nests/${nestId}/analysis/${documentType}/manual-upload-url`,
      null,
    );

    return unwrapResponseData(response.data);
  },

  completeManualUpload: async (
    nestId: string,
    documentType: AnalysisDocumentType,
    s3Key: string,
  ): Promise<ManualUploadCompleteData> => {
    const response = await apiClient.post<ApiEnvelope<ManualUploadCompleteData>>(
      `/nests/${nestId}/analysis/${documentType}/manual-upload-complete`,
      { s3_key: s3Key },
    );

    return unwrapResponseData(response.data);
  },

  requestClauseAnalysis: async (
    nestId: string,
    clauses: string[],
  ): Promise<ClauseTaskData[]> => {
    const response = await apiClient.post<ApiEnvelope<ClauseTaskData[]>>(
      `${createClauseAnalysisPath(nestId)}/analyze`,
      { clauses },
    );

    return unwrapResponseData(response.data);
  },

  getClauseStatus: async (
    nestId: string,
    taskId: string,
  ): Promise<ClauseTaskStatusData> => {
    const response = await apiClient.get<ApiEnvelope<ClauseTaskStatusData>>(
      `${createClauseAnalysisPath(nestId)}/${taskId}`,
    );

    return unwrapResponseData(response.data);
  },

  getRegistryOcrStatus: async (
    nestId: string,
    taskId: string,
  ): Promise<OcrStatusData> => {
    const response = await apiClient.get<ApiEnvelope<OcrStatusData>>(
      `/nests/${nestId}/analysis/registry/ocr/${taskId}`,
    );

    return unwrapResponseData(response.data);
  },

  getRegistryLlmReadiness: async (
    nestId: string,
  ): Promise<RegistryLlmReadinessData> => {
    const response = await apiClient.get<ApiEnvelope<RegistryLlmReadinessData>>(
      `/nests/${nestId}/analysis/registry/llm/readiness`,
    );

    return unwrapResponseData(response.data);
  },

  getLedgerAnalysisReadiness: async (
    nestId: string,
  ): Promise<LedgerAnalysisReadinessData> => {
    const response = await apiClient.get<ApiEnvelope<LedgerAnalysisReadinessData>>(
      `/nests/${nestId}/analysis/ledger/readiness`,
    );

    return unwrapResponseData(response.data);
  },

  getRegistryReissueReadiness: async (
    nestId: string,
    sourceStatusId: string,
  ): Promise<RegistryReissueReadinessData> => {
    const response = await apiClient.get<ApiEnvelope<RegistryReissueReadinessData>>(
      `/nests/${nestId}/analysis/registry/reissue/readiness`,
      { params: { sourceStatusId } },
    );

    return unwrapResponseData(response.data);
  },

  requestRegistryReissue: async (
    nestId: string,
    sourceStatusId: string,
  ): Promise<RegistryReissueData> => {
    const response = await apiClient.post<ApiEnvelope<RegistryReissueData>>(
      `/nests/${nestId}/analysis/registry/reissue`,
      { source_status_id: sourceStatusId },
    );

    return unwrapResponseData(response.data);
  },

  getRegistryReissueStatus: async (
    nestId: string,
    taskId: string,
  ): Promise<RegistryReissueStatusData> => {
    const response = await apiClient.get<ApiEnvelope<RegistryReissueStatusData>>(
      `/nests/${nestId}/analysis/registry/reissue/${taskId}`,
    );

    return unwrapResponseData(response.data);
  },

  getRegistryReissueAnalysisStatus: async (
    nestId: string,
    targetStatusId: string,
  ): Promise<RegistryReissueStatusData> => {
    const response = await apiClient.get<ApiEnvelope<RegistryReissueStatusData>>(
      `/nests/${nestId}/analysis/registry/reissue/analysis`,
      { params: { targetStatusId } },
    );

    return unwrapResponseData(response.data);
  },

  createRegistryReissueManualUploadUrl: async (
    nestId: string,
    sourceStatusId: string,
  ): Promise<ManualUploadPresignData> => {
    const response = await apiClient.post<ApiEnvelope<ManualUploadPresignData>>(
      `/nests/${nestId}/analysis/registry/reissue/manual-upload-url`,
      { source_status_id: sourceStatusId },
    );

    return unwrapResponseData(response.data);
  },

  completeRegistryReissueManualUpload: async (
    nestId: string,
    sourceStatusId: string,
    s3Key: string,
  ): Promise<RegistryReissueData> => {
    const response = await apiClient.post<ApiEnvelope<RegistryReissueData>>(
      `/nests/${nestId}/analysis/registry/reissue/manual-upload-complete`,
      { source_status_id: sourceStatusId, s3_key: s3Key },
    );

    return unwrapResponseData(response.data);
  },

  analyzeRegistryWithLlm: async (
    nestId: string,
    options: RegistryLlmAnalyzeOptions = {},
  ): Promise<LlmReportData> => {
    const body = {
      ...(options.reissueTaskId ? { reissue_task_id: options.reissueTaskId } : {}),
      ...(options.sourceStatusId ? { source_status_id: options.sourceStatusId } : {}),
    };
    const response = await apiClient.post<ApiEnvelope<LlmReportData>>(
      `/nests/${nestId}/analysis/registry/llm`,
      Object.keys(body).length > 0 ? body : undefined,
    );

    return unwrapResponseData(response.data);
  },

  analyzeLedger: async (
    nestId: string,
    options: LedgerAnalyzeOptions = {},
  ): Promise<LlmReportData> => {
    const body = {
      ...(options.sourceStatusId ? { source_status_id: options.sourceStatusId } : {}),
      ...(options.useLlm ? { use_llm: true } : {}),
    };
    const response = await apiClient.post<ApiEnvelope<LlmReportData>>(
      `/nests/${nestId}/analysis/ledger`,
      Object.keys(body).length > 0 ? body : undefined,
    );

    return unwrapResponseData(response.data);
  },

  getLatestRegistryLlmReport: async (nestId: string): Promise<LlmReportData | null> => {
    const response = await apiClient.get<ApiEnvelope<LlmReportData>>(
      `/nests/${nestId}/reports/registry-llm/latest`,
    );

    return unwrapNullableResponseData(response.data);
  },

  getLatestLedgerReport: async (nestId: string): Promise<LlmReportData | null> => {
    const response = await apiClient.get<ApiEnvelope<LlmReportData>>(
      `/nests/${nestId}/reports/ledger/latest`,
    );

    return unwrapNullableResponseData(response.data);
  },

  getRegistryLlmReport: async (
    nestId: string,
    reportId: string,
  ): Promise<LlmReportData> => {
    const response = await apiClient.get<ApiEnvelope<LlmReportData>>(
      `/nests/${nestId}/reports/registry-llm/${reportId}`,
    );

    return unwrapResponseData(response.data);
  },

  getLedgerReport: async (
    nestId: string,
    reportId: string,
  ): Promise<LlmReportData> => {
    const response = await apiClient.get<ApiEnvelope<LlmReportData>>(
      `/nests/${nestId}/reports/ledger/${reportId}`,
    );

    return unwrapResponseData(response.data);
  },
};

// S3 presigned PUT은 Authorization 헤더가 섞이면 서명이 깨지므로
// 공용 apiClient(axios) 대신 fetch로 직접 호출한다.
export const uploadPdfToPresignedUrl = async (
  uploadUrl: string,
  file: File,
): Promise<void> => {
  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/pdf' },
    body: file,
  });

  if (!response.ok) {
    throw new Error(`S3 업로드 실패 (HTTP ${response.status})`);
  }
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

export const pollClauseUntilSettled = async (
  nestId: string,
  taskId: string,
  options: ClausePollOptions = {},
): Promise<ClauseTaskStatusData | null> => {
  const intervalMs = options.intervalMs ?? 5_000;
  const maxAttempts = options.maxAttempts ?? 36;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (options.shouldContinue && !options.shouldContinue()) {
      return null;
    }

    const status = await analysisAPI.getClauseStatus(nestId, taskId);
    options.onStatus?.(status);

    if (status.status === 'SUCCESS' || status.status === 'FAILED') {
      return status;
    }

    await wait(intervalMs);
  }

  return null;
};

export const pollRegistryOcrUntilSettled = async (
  nestId: string,
  taskId: string,
  options: OcrPollOptions = {},
): Promise<OcrStatusData | null> => {
  const intervalMs = options.intervalMs ?? 5_000;
  const maxAttempts = options.maxAttempts ?? 36;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (options.shouldContinue && !options.shouldContinue()) {
      return null;
    }

    const status = await analysisAPI.getRegistryOcrStatus(nestId, taskId);
    options.onStatus?.(status);

    if (status.status === 'SUCCESS' || status.status === 'FAILED') {
      return status;
    }

    await wait(intervalMs);
  }

  return null;
};

export const pollLedgerReadinessUntilSettled = async (
  nestId: string,
  options: LedgerReadinessPollOptions = {},
): Promise<LedgerAnalysisReadinessData | null> => {
  const intervalMs = options.intervalMs ?? 5_000;
  const maxAttempts = options.maxAttempts ?? 36;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (options.shouldContinue && !options.shouldContinue()) {
      return null;
    }

    const readiness = await analysisAPI.getLedgerAnalysisReadiness(nestId);
    options.onStatus?.(readiness);

    if (readiness.reason !== 'PARSE_PENDING') {
      return readiness;
    }

    await wait(intervalMs);
  }

  return null;
};

export const pollRegistryReissueIssuanceUntilSettled = async (
  nestId: string,
  taskId: string,
  options: RegistryReissuePollOptions = {},
): Promise<RegistryReissueStatusData | null> => {
  const intervalMs = options.intervalMs ?? 5_000;
  const maxAttempts = options.maxAttempts ?? 36;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (options.shouldContinue && !options.shouldContinue()) {
      return null;
    }

    const status = await analysisAPI.getRegistryReissueStatus(nestId, taskId);
    options.onStatus?.(status);

    if (
      status.issuance_status === 'SUCCESS' ||
      status.issuance_status === 'FAILED'
    ) {
      return status;
    }

    await wait(intervalMs);
  }

  return null;
};

export const pollRegistryReissueAnalysisUntilSettled = async (
  nestId: string,
  targetStatusId: string,
  options: RegistryReissuePollOptions = {},
): Promise<RegistryReissueStatusData | null> => {
  const intervalMs = options.intervalMs ?? 5_000;
  const maxAttempts = options.maxAttempts ?? 36;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (options.shouldContinue && !options.shouldContinue()) {
      return null;
    }

    const status = await analysisAPI.getRegistryReissueAnalysisStatus(
      nestId,
      targetStatusId,
    );
    options.onStatus?.(status);

    if (
      status.issuance_status === 'FAILED' ||
      status.ocr_status === 'FAILED' ||
      status.change_status === 'FAILED' ||
      status.change_status === 'UNCHANGED' ||
      status.change_status === 'CHANGED'
    ) {
      return status;
    }

    await wait(intervalMs);
  }

  return null;
};
