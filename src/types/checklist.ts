/**
 * 깡통전세 위험도 분석 — 백엔드 RiskLevelEnum과 일치.
 * 백엔드: app/models/enums.py RiskLevelEnum
 * (백엔드는 gap_ratio = (시세-보증금)/시세 기준, UI는 전세가율 = 보증금/시세 = 100% - gap_ratio 로 표시)
 *   SAFE     gap_ratio ≥ 30%   (전세가율 ≤ 70%)
 *   CAUTION  20% ≤ gap_ratio < 30%   (70% < 전세가율 ≤ 80%)
 *   DANGER    0% < gap_ratio < 20%   (80% < 전세가율 < 100%)
 *   CRITICAL gap_ratio ≤ 0% (깡통)   (전세가율 ≥ 100%)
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

/**
 * 보증보험 가입 가능 여부 판정 — 백엔드 InsuranceStatusEnum과 일치.
 * 백엔드: app/models/enums.py InsuranceStatusEnum
 *   ELIGIBLE   가입 가능
 *   INELIGIBLE 가입 불가 (ineligible_reasons에 사유 포함)
 *   PENDING    판정 보류 (시세/OCR/위반건축물 정보 부재)
 */
export type InsuranceStatus = 'ELIGIBLE' | 'INELIGIBLE' | 'PENDING';

/**
 * 보증보험 미충족 사유 코드 — 백엔드 IneligibleReasonData.code 와 일치.
 * - DEPOSIT_LIMIT_EXCEEDED: 보증금 한도 초과 (수도권 7억 / 기타 5억)
 * - COLLATERAL_RATIO_EXCEEDED: 담보인정비율 초과 (>90%)
 * - MORTGAGE_EXCEEDED: 선순위채권비율 초과 (>60%)
 * - ILLEGAL_BUILDING: 위반건축물 (아파트 제외)
 * - RIGHTS_INFRINGEMENT: 권리침해 (경매/압류/가압류/가처분/가등기)
 */
export type InsuranceIneligibleCode =
  | 'DEPOSIT_LIMIT_EXCEEDED'
  | 'COLLATERAL_RATIO_EXCEEDED'
  | 'MORTGAGE_EXCEEDED'
  | 'ILLEGAL_BUILDING'
  | 'RIGHTS_INFRINGEMENT';

export interface IneligibleReason {
  /** 백엔드 코드 — 신규 코드가 추가될 수 있어 union을 좁혀 받지 않는다. */
  code: InsuranceIneligibleCode | string;
  message: string;
}

/** POST /api/v1/nests/{nestId}/analysis/insurance 요청 본문. */
export interface InsuranceAnalysisRequest {
  /** 선순위 임차인 보증금 합계(원). 다가구일 때만 선택 입력. */
  senior_claim_amount?: number | null;
}

/** InsuranceAnalysisData.analysis — 판정에 사용된 상세 분석 데이터. */
export interface InsuranceAnalysisDetail {
  deposit: number;
  estimated_price: number | null;
  region: string;
  deposit_limit: number;
  prior_lien_total: number;
  prior_lien_ratio: number | null;
  collateral_ratio: number | null;
  is_violation_building: boolean | null;
  has_ocr_data: boolean;
  has_rights_infringement: boolean;
  rights_infringement_details: string[];
}

/** POST /api/v1/nests/{nestId}/analysis/insurance 응답 데이터(BaseResponse.data). */
export interface InsuranceAnalysisData {
  status: InsuranceStatus;
  /** PENDING이면 null. */
  eligible: boolean | null;
  ineligible_reasons: IneligibleReason[];
  warnings: string[];
  analysis: InsuranceAnalysisDetail;
}

/** GET /api/v1/nests/{nestId}/analysis/risk 응답 데이터. 분석 이력이 없으면 null. */
export interface RiskReportData {
  deposit: number;
  estimated_price: number;
  price_source: string;
  gap_amount: number;
  gap_ratio: number;
  risk_level: RiskLevel;
  risk_description: string | null;
  insurance_eligible: boolean | null;
  insurance_ineligible_reasons: string[] | null;
  /** 7일 경과 여부. true면 재분석 권유. */
  is_stale: boolean;
  /** ISO 8601 (UTC). */
  created_at: string;
}

/** GET /api/v1/nests/{nestId}/analysis/insurance 응답 데이터. 분석 이력이 없으면 null. */
export interface InsuranceReportData {
  eligible: boolean;
  ineligible_reasons: IneligibleReason[];
  is_stale: boolean;
  created_at: string;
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
