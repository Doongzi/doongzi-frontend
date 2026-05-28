import type { BaseResponse } from './common';

export type DocumentDataType = 'registry' | 'contract' | 'building';
export type RiskGrade = 'low' | 'medium' | 'high';
export type IssueSeverity = 'warning' | 'danger';
export type AnalysisDocumentType = 'registry' | 'ledger';
export type IssuanceTaskStatus = 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED';
export type RegistryChangeStatus = 'PENDING' | 'UNCHANGED' | 'CHANGED' | 'FAILED';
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

export type RegistryReissueReadinessReason =
  | 'READY'
  | 'NO_REGISTRY_FILE'
  | 'NO_PREVIOUS_REPORT'
  | 'OCR_NOT_READY'
  | 'SOURCE_STATUS_NOT_FOUND'
  | 'SOURCE_STATUS_NOT_ALLOWED'
  | 'ACTIVE_REGISTRY_ISSUANCE_EXISTS';

export interface RegistryReissueReadinessData {
  can_reissue: boolean;
  reason: RegistryReissueReadinessReason;
  previous_file_id: string | null;
  previous_report_id: string | null;
  source_status_id: string | null;
  source_item_key: string | null;
  target_item_key: string | null;
  active_task_id: string | null;
}

export interface RegistryReissueData {
  task_id: string;
  status: IssuanceTaskStatus;
  change_status: RegistryChangeStatus | null;
  source_status_id: string;
  source_item_key: string;
  target_item_key: string;
}

export interface RegistryReissueStatusData {
  task_id: string;
  issuance_status: IssuanceTaskStatus;
  file_url: string | null;
  error_code: string | null;
  ocr_task_id: string | null;
  ocr_status: IssuanceTaskStatus | null;
  ocr_error_code: string | null;
  change_status: RegistryChangeStatus | null;
  previous_report_id: string | null;
  source_status_id: string | null;
  source_item_key: string | null;
  target_item_key: string | null;
  issued_at: string | null;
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

export type RegistryLedgerType = '집합건물' | '일반건물' | '토지' | '미확정';
export type RegistryLlmJsonRecord = Record<string, unknown>;

export interface RegistryLlmUserGuide extends RegistryLlmJsonRecord {
  계약판단?: string | null;
  한줄요약?: string | null;
  설명?: string | null;
  위험등급?: string | null;
  선순위채권합계?: number | string | null;
  주의사항?: unknown[];
  체크리스트?: unknown[];
}

export interface RegistryLlmReportOutput extends RegistryLlmJsonRecord {
  등기부유형?: RegistryLedgerType | string | null;
  유형판별실패사유?: string | null;
  물건정보?: RegistryLlmJsonRecord | null;
  소유권현황?: RegistryLlmJsonRecord | null;
  권리부담?: RegistryLlmJsonRecord | null;
  재무위험?: RegistryLlmJsonRecord | null;
  위험도?: RegistryLlmJsonRecord | null;
  사용자안내?: RegistryLlmUserGuide | null;
  종합평가?: RegistryLlmUserGuide | null;
  집주인정보?: RegistryLlmJsonRecord | null;
  보증금관련분쟁이력?: RegistryLlmJsonRecord | null;
  집정보?: RegistryLlmJsonRecord | null;
}

export type LedgerRiskSeverity = 'SAFE' | 'CAUTION' | 'DANGER' | 'UNKNOWN';
export type LedgerParseStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';
export type LedgerAnalysisReadinessReason =
  | 'READY'
  | 'NO_FILE'
  | 'NO_PARSED_TEXT'
  | 'PARSE_PENDING'
  | 'PARSE_FAILED';

export interface LedgerAnalysisReadinessData {
  has_file: boolean;
  file_id: string | null;
  parse_status: LedgerParseStatus | null;
  parse_error_code: string | null;
  parse_warnings: string[];
  can_analyze: boolean;
  reason: LedgerAnalysisReadinessReason;
  latest_report_id: string | null;
  latest_report_created_at: string | null;
}

export interface LedgerRiskItem extends RegistryLlmJsonRecord {
  code: string;
  severity: LedgerRiskSeverity;
  title: string;
  message: string;
  evidence_refs: string[];
  confidence: 'HIGH' | 'MEDIUM' | 'LOW' | string;
  method: 'rule' | string;
}

export interface LedgerReportSummary extends RegistryLlmJsonRecord {
  status: LedgerRiskSeverity;
  title: string;
  message: string;
  primary_findings: string[];
}

export interface LedgerEvidenceSnippet extends RegistryLlmJsonRecord {
  ref: string;
  label: string;
  text: string;
}

export interface LedgerReportEvidence extends RegistryLlmJsonRecord {
  source_file_id: string;
  evidence_refs: string[];
  evidence_snippets: LedgerEvidenceSnippet[];
}

export interface LedgerAiCommentary extends RegistryLlmJsonRecord {
  headline: string | null;
  summary: string | null;
  change_history_comment: string | null;
  change_history_items: Array<{
    date: string | null;
    title: string | null;
    summary: string | null;
    checkpoint: string | null;
    tone: 'SAFE' | 'CAUTION' | 'DANGER' | string;
  }>;
  contract_checkpoints: string[];
  caution: string | null;
}

export interface LedgerReportOutput extends RegistryLlmJsonRecord {
  document_info: {
    document_type: '건축물대장' | string;
    ledger_type: string | null;
    detected_ledger_type: string | null;
  };
  summary: LedgerReportSummary;
  facts: RegistryLlmJsonRecord;
  risks: LedgerRiskItem[];
  evidence: LedgerReportEvidence;
  ai_commentary?: LedgerAiCommentary | null;
}

export interface LlmReportData {
  id: string;
  nest_id: string | null;
  file_id: string | null;
  output_report: RegistryLlmReportOutput | LedgerReportOutput;
  summary: RegistryLlmUserGuide | LedgerReportSummary | RegistryLlmJsonRecord | null;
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
