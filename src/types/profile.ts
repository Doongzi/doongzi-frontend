import type {
  ClauseAnalysisData,
  ClauseErrorCode,
  ClauseTaskStatus,
} from './analysis';

export type PropertyType = 'APARTMENT' | 'OFFICETEL' | 'VILLA' | 'DETACHED' | 'DAGAGU';
export type ContractType = 'JEONSE' | 'WOLSE';

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  APARTMENT: '아파트',
  OFFICETEL: '오피스텔',
  VILLA: '빌라',
  DETACHED: '단독주택',
  DAGAGU: '다가구',
};

export const CONTRACT_TYPE_LABELS: Record<ContractType, string> = {
  JEONSE: '전세',
  WOLSE: '월세',
};
export type UserProvider = 'LOCAL' | 'GOOGLE' | 'KAKAO' | 'NAVER';

export interface UserProfile {
  user_id: string;
  email: string | null;
  nickname: string;
  provider?: UserProvider | null;
  profile_url: string | null;
  created_at: string;
  marketing_agreed: boolean;
}

export interface UpdateMeRequest {
  nickname?: string;
  profile_url?: string | null;
}

export type IssuanceStatus = 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED';

export interface ClauseLatestResult {
  input_clause: string;
  task_id: string | null;
  status: ClauseTaskStatus | null;
  error_code: ClauseErrorCode | null;
  analysis: ClauseAnalysisData | null;
}

export interface NestSummary {
  id: string;
  user_id: string;
  type_id: number | null;
  property_type?: PropertyType | null;
  contract_type: ContractType;
  address_road: string;
  address_detail: string | null;
  name: string;
  deposit: number;
  rent: number;
  exclusive_area: number | null;
  memo: string | null;
  clauses?: string[] | null;
  latest_clause_results?: ClauseLatestResult[];
  is_violation_building: boolean | null;
  created_at: string;
  updated_at: string | null;

  // 사용자에게 노출된 최신 발급 상태 — 숨김 자동 발급 task는 제외
  latest_registry_task_id?: string | null;
  latest_ledger_task_id?: string | null;
  latest_registry_status?: IssuanceStatus | null;
  latest_ledger_status?: IssuanceStatus | null;

  // 사용자에게 노출된 성공 파일 보유 여부 — 숨김 자동 발급 파일은 제외
  has_registry_file?: boolean;
  has_ledger_file?: boolean;

  // 파일 URL (상세 전용) — 사용자에게 노출된 가장 최근 SUCCESS 파일의 presigned URL
  latest_registry_file_url?: string | null;
  latest_ledger_file_url?: string | null;
}

export interface CreateNestRequest {
  name: string;
  address_road: string;
  address_detail?: string | null;
  property_type: PropertyType;
  contract_type: ContractType;
  deposit: number;
  rent: number;
  exclusive_area?: number | null;
  memo?: string | null;
}

export interface UpdateNestRequest {
  name?: string;
  memo?: string | null;
  exclusive_area?: number | null;
  clauses?: string[] | null;
}

export type DeleteNestData = null;
