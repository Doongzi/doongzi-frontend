import type { BaseResponse } from './common';

export type RiskLevel = 'safe' | 'warning' | 'danger';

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
  | '\uC544\uD30C\uD2B8'
  | '\uC624\uD53C\uC2A4\uD154'
  | '\uC5F0\uB9BD,\uB2E4\uC138\uB300\uC8FC\uD0DD'
  | '\uB2E8\uB3C5,\uB2E4\uAC00\uAD6C';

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

export interface ExportPDFResponse extends BaseResponse {
  pdfUrl?: string;
}

export interface SendEmailResponse extends BaseResponse {}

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
