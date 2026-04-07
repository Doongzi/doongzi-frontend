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
}

export interface UpdateMeRequest {
  nickname?: string;
  profile_url?: string | null;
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
  created_at: string;
  updated_at: string | null;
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

export interface UpdateNestRequest extends Partial<Omit<CreateNestRequest, 'property_type' | 'exclusive_area'>> {
  contract_type?: ContractType;
  property_type?: PropertyType | null;
}

export type DeleteNestData = null;
