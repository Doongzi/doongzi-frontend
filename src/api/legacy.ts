import { env } from '../config/env';
import type { AnalysisResult, ScanResponse } from '../types/analysis';
import { legacyApiClient } from './index';

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === 'object' && value !== null;

const isRiskGrade = (value: unknown): value is AnalysisResult['riskGrade'] =>
  value === 'low' || value === 'medium' || value === 'high';

const emptyAnalysis = (summary: string): AnalysisResult => ({
  riskGrade: 'low',
  summary,
  issues: [],
  autoCheckItems: [],
});

export const LEGACY_TEST_USER_ID = '61a8fc1d-67b0-45db-b913-602654b45c3c';

export const postLegacyScanMultipart = async <T = unknown>(formData: FormData) => {
  const response = await legacyApiClient.post<T>(env.legacyScanWebhookUrl, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return response.data;
};

export const postLegacyChecklistJson = async <T = unknown>(payload: Record<string, unknown>) => {
  const response = await legacyApiClient.post<T>(env.legacyChecklistWebhookUrl, payload);
  return response.data;
};

export const createLegacyFailureScanResponse = (
  message: string,
  summary = '서버 연결 오류',
): ScanResponse => ({
  success: false,
  message,
  analysis: emptyAnalysis(summary),
});

export const normalizeLegacyScanResponse = (
  payload: unknown,
  options: {
    fallbackMessage: string;
    fallbackSummary: string;
    defaultSuccess?: boolean;
  },
): ScanResponse => {
  const { fallbackMessage, fallbackSummary, defaultSuccess = true } = options;

  if (!isRecord(payload)) {
    return {
      success: defaultSuccess,
      message: fallbackMessage,
      analysis: emptyAnalysis(fallbackSummary),
    };
  }

  const rawAnalysis = isRecord(payload.analysis) ? payload.analysis : null;

  return {
    success: typeof payload.success === 'boolean' ? payload.success : defaultSuccess,
    message:
      typeof payload.message === 'string' && payload.message.trim()
        ? payload.message
        : fallbackMessage,
    analysis: {
      riskGrade: isRiskGrade(rawAnalysis?.riskGrade) ? rawAnalysis.riskGrade : 'low',
      summary:
        typeof rawAnalysis?.summary === 'string' && rawAnalysis.summary.trim()
          ? rawAnalysis.summary
          : fallbackSummary,
      issues: Array.isArray(rawAnalysis?.issues) ? (rawAnalysis.issues as AnalysisResult['issues']) : [],
      autoCheckItems: Array.isArray(rawAnalysis?.autoCheckItems)
        ? (rawAnalysis.autoCheckItems as AnalysisResult['autoCheckItems'])
        : [],
    },
    result: typeof payload.result === 'string' ? payload.result : undefined,
    fileKey: typeof payload.fileKey === 'string' ? payload.fileKey : undefined,
    uploadedFiles: Array.isArray(payload.uploadedFiles)
      ? (payload.uploadedFiles as ScanResponse['uploadedFiles'])
      : undefined,
  };
};
