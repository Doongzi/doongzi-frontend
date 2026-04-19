import type { BaseResponse } from './common';

export type RiskLevel = 'safe' | 'warning' | 'danger' | 'unknown';

export interface RiskCheckResponse extends BaseResponse {
  result: {
    riskLevel: RiskLevel;
    ratio: number;
    message: string;
    graphData: {
      safeLine: number;
      current: number;
    };
    extraToWarningAmount?: number;
    extraToDangerAmount?: number;
    mortgageMessage?: string;
  };
}

export type RiskPropertyType =
  | '아파트'
  | '오피스텔'
  | '연립,다세대주택'
  | '단독,다가구';

export interface RiskAnalysisRequest {
  address: string;
  deposit: number;
  area: number;
  propertyType: RiskPropertyType;
}

export interface RiskAnalysisResponse extends BaseResponse {
  riskLevel: string;
  riskScore: number;
  recommendations?: string[];
}

export interface InsuranceCheckRequest {
  address: string;
  deposit: number;
  monthlyRent?: number;
}

export type InsuranceVerdict = 'PASS' | 'FAIL' | 'REVIEW_REQUIRED';

export interface InsuranceCheckItem {
  id: number;
  question: string;
  verdict: InsuranceVerdict;
  reason_why: string;
  user_id: string;
}

export interface InsuranceCheckResponse extends BaseResponse {
  results?: InsuranceCheckItem[];
  details?: string;
}

export type ChecklistStatusValue = 'LOCKED' | 'TODO' | 'SUCCESS';

export interface ChecklistStatusItem {
  id: string;
  item_key: string;
  status: ChecklistStatusValue;
}

export interface ChecklistToggleData {
  updated: Array<{ status_id: string; status: ChecklistStatusValue }>;
}

export interface ChecklistStageProgress {
  stage: 'PRE' | 'CONTRACT' | 'POST';
  total: number;
  checked: number;
  progress_percent: number;
}

export interface ChecklistProgressData {
  total: number;
  checked: number;
  progress_percent: number;
  by_stage: ChecklistStageProgress[];
}

export interface ChecklistItem {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  helpKeyword?: string;
}

export interface ChecklistTab {
  id: 'before' | 'during' | 'after';
  name: string;
  items: ChecklistItem[];
}
