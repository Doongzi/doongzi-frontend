import type { PostcodeSelectedAddress } from './nestAddress';

export interface ValidatedNestAddressSnapshot {
  fullAddress: string;
  jibunAddress: string | null;
  zonecode: string | null;
  buildingName: string | null;
  detailValidated: boolean;
  dong: string | null;
  floor: string | null;
  ho: string | null;
  admCd: string;
  rnMgtSn: string;
  udrtYn: string;
  buldMnnm: string;
  buldSlno: string;
  bdMgtSn: string | null;
}

export interface LocalNestDraft {
  id: string;
  name: string;
  addressRoad: string;
  addressDetail: string | null;
  fullAddress?: string | null;
  zonecode?: string | null;
  jibunAddress?: string | null;
  buildingName?: string | null;
  detailValidated?: boolean;
  postcodeSelection?: PostcodeSelectedAddress | null;
  validatedAddress?: ValidatedNestAddressSnapshot | null;
  deposit: number | null;
  rent: number | null;
  memo: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SelectedNestSummary {
  id: string;
  name: string;
  addressRoad: string;
  addressDetail: string | null;
  fullAddress?: string | null;
  zonecode?: string | null;
}
