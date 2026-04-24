import type { BaseResponse } from './common';

export type DocumentDataType = 'registry' | 'contract' | 'building';
export type RiskGrade = 'low' | 'medium' | 'high';
export type IssueSeverity = 'warning' | 'danger';
export type AnalysisDocumentType = 'registry' | 'ledger';
export type IssuanceTaskStatus = 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED';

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
}

export interface ManualUploadPresignData {
  upload_url: string;
  s3_key: string;
}

export interface ManualUploadCompleteData {
  issuance_task_id: string;
  status: IssuanceTaskStatus;
}
