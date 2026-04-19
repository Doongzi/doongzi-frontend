import type { PropertyType } from './profile';

export interface PostcodeSelectedAddress {
  address: string;
  addressType: 'R' | 'J';
  userSelectedType: 'R' | 'J';
  bname: string;
  buildingName: string;
  apartment: 'Y' | 'N';
  zonecode: string;
  jibunAddress: string;
  roadAddress: string;
  autoJibunAddress?: string;
  autoRoadAddress?: string;
}

export interface ValidateNestAddressRequest {
  selectedAddress: PostcodeSelectedAddress;
  addressDetail: string;
}

export interface ValidateNestAddressData {
  road_address: string;
  jibun_address: string | null;
  zonecode: string | null;
  building_name: string | null;
  address_detail: string | null;
  full_address: string;
  detail_validated: boolean;
  dong: string | null;
  floor: string | null;
  ho: string | null;
  adm_cd: string;
  rn_mgt_sn: string;
  udrt_yn: string;
  buld_mnnm: string;
  buld_slno: string;
  bd_mgt_sn: string | null;
  property_type: PropertyType | null;
  property_type_reason: string | null;
  property_type_candidates: PropertyType[];
  exclusive_area: number | null;
  dong_candidates: string[];
  matched_dong: string | null;
}

export interface NestResolveAreaRequest {
  selectedDong?: string | null;
}

export interface NestResolveAreaData {
  exclusive_area: number | null;
  dong_candidates: string[];
  matched_dong: string | null;
}
