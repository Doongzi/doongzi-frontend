export type PropertyType = 'APARTMENT' | 'OFFICETEL' | 'VILLA' | 'DETACHED' | 'MULTI_FAMILY';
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
  address_road: string;
  address_detail: string | null;
  name: string;
  deposit: number | null;
  rent: number | null;
  memo: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateNestRequest {
  name: string;
  type_id?: number | null;
  property_type?: PropertyType | null;
  address_road: string;
  address_detail?: string | null;
  deposit?: number | null;
  rent?: number | null;
  memo?: string | null;
  image_url?: string | null;
}

export interface UpdateNestRequest extends Partial<CreateNestRequest> {}

export type DeleteNestData = null;
