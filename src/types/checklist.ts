import type { BaseResponse } from './common';

/**
 * 깡통전세 위험도 분석 — 백엔드 RiskLevelEnum과 일치.
 * 백엔드: app/models/enums.py RiskLevelEnum
 *   SAFE     gap_ratio ≥ 30%
 *   CAUTION  20% ≤ gap_ratio < 30%
 *   DANGER    0% < gap_ratio < 20%
 *   CRITICAL gap_ratio ≤ 0% (깡통)
 */
export type RiskLevel = 'SAFE' | 'CAUTION' | 'DANGER' | 'CRITICAL';

/** POST /api/v1/nests/{nestId}/analysis/risk 요청 본문. */
export interface RiskAnalysisRequest {
  /** 선순위채권 총액(원). 다가구일 때만 선택 입력. 미입력 시 백엔드가 역산 안내. */
  senior_claim_amount?: number | null;
}

/** RiskAnalysisData.inputs — 분석에 사용된 입력값 스냅샷. */
export interface RiskAnalysisInputs {
  deposit: number;
  exclusive_area: number | null;
  estimated_price: number;
  price_source: string;
  price_rank: number;
  senior_claim_amount: number | null;
}

/** RiskAnalysisData.threshold — 다가구 + 선순위채권 미입력 시 역산 결과. */
export interface RiskThreshold {
  safe_threshold: number;
  caution_threshold: number;
  danger_threshold: number;
  message: string;
}

/** POST /api/v1/nests/{nestId}/analysis/risk 응답 데이터(BaseResponse.data). */
export interface RiskAnalysisData {
  inputs: RiskAnalysisInputs;
  /** (선순위채권 + 보증금) / 시세. 1.0 초과 시 깡통. */
  risk_ratio: number;
  /** (시세 - 보증금) / 시세 × 100 (%). */
  gap_ratio: number;
  risk_level: RiskLevel;
  risk_description: string;
  /** 보증보험 가입 요건 충족 여부. NULL = 미확인 또는 7일 경과. */
  insurance_eligible: boolean | null;
  insurance_ineligible_reasons: string[] | null;
  /** 시세 미조회·보증보험 stale 등 안내 문구. */
  warnings: string[];
  /** 다가구 + senior_claim_amount 미입력 시 역산 결과. */
  threshold: RiskThreshold | null;
  /** 위험도 계산 공식 설명 문자열. */
  formula: string;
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
