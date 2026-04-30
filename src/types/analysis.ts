import type { BaseResponse } from './common';

export type DocumentDataType = 'registry' | 'contract' | 'building';
export type RiskGrade = 'low' | 'medium' | 'high';
export type IssueSeverity = 'warning' | 'danger';
export type AnalysisDocumentType = 'registry' | 'ledger';
export type IssuanceTaskStatus = 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED';
export type ClauseTaskStatus = IssuanceTaskStatus;
export type ClauseAnalysisStatus =
  | 'TOXIC_MANDATORY'
  | 'TOXIC_CONDITIONAL'
  | 'CAUTION'
  | 'NORMAL';
export type ClauseErrorCode =
  | 'DISPATCH_FAILED'
  | 'ANALYSIS_FAILED'
  | 'LLM_FAILED'
  | 'STALE_PENDING'
  | 'STALE_PROCESSING'
  | 'WORKER_DEAD'
  | 'UNKNOWN';

export interface ScanIssue {
  title: string;
  severity: IssueSeverity;
  description: string;
}

export interface AutoCheckItem {
  id: string;
  completed: boolean;
  reason?: string;
}

export interface ToxicClause {
  article: string;
  original: string;
  risk: string;
  recommendation: string;
}

export interface AnalysisResult {
  riskGrade: RiskGrade;
  summary: string;
  issues: ScanIssue[];
  autoCheckItems: AutoCheckItem[];
}

export interface ScanResponse extends BaseResponse {
  analysis: AnalysisResult;
  uploadedFiles?: Array<{
    filename: string;
    url: string;
  }>;
  result?: string;
  fileKey?: string;
}

export interface DeepAnalysisResponse extends BaseResponse {
  report: {
    score: number;
    toxicClauses: ToxicClause[];
    safeClauses: string[];
  };
}

export interface RegistryResponse extends BaseResponse {
  registryUrl?: string;
  requestId?: string;
  estimatedTime?: number;
}

export interface IssuanceData {
  task_id: string;
  status: IssuanceTaskStatus;
}

export interface IssuanceStatusData extends IssuanceData {
  file_url: string | null;
  error_code: string | null;
  ocr_task_id?: string | null;
}

export interface OcrStatusData {
  task_id: string;
  status: IssuanceTaskStatus;
  error_code: string | null;
}

export interface ManualUploadPresignData {
  upload_url: string;
  s3_key: string;
}

export interface ManualUploadCompleteData {
  issuance_task_id: string;
  status: IssuanceTaskStatus;
}

export interface ClauseTaskData {
  task_id: string;
  status: ClauseTaskStatus;
}

export type ClauseDocType = 'precedent' | 'law' | 'unknown';

export interface ClauseRagSource {
  title: string;
  content: string;
  doc_type?: ClauseDocType | null;
}

export interface ClauseAnalysisData {
  status: ClauseAnalysisStatus;
  category: string | null;
  legal_basis: string | null;
  explanation: string;
  tenant_advice: string | null;
  rag_sources: ClauseRagSource[];
  model_used: string;
  created_at: string;
}

export interface ClauseTaskStatusData extends ClauseTaskData {
  input_clause: string;
  error_code: ClauseErrorCode | null;
  analysis: ClauseAnalysisData | null;
}

export interface LlmReportData {
  id: string;
  nest_id: string | null;
  file_id: string | null;
  output_report: Record<string, unknown>;
  summary: Record<string, unknown> | null;
  ai_model: string;
  created_at: string;
}

export type RegistryLlmReadinessReason =
  | 'READY'
  | 'NO_FILE'
  | 'OCR_PENDING'
  | 'OCR_FAILED'
  | 'NO_OCR_TEXT'
  | 'NO_OCR_TASK';

export interface RegistryLlmReadinessData {
  has_file: boolean;
  file_id: string | null;
  ocr_task_id: string | null;
  ocr_status: IssuanceTaskStatus | null;
  ocr_error_code: string | null;
  can_analyze: boolean;
  reason: RegistryLlmReadinessReason;
  latest_report_id: string | null;
  latest_report_created_at: string | null;
}
