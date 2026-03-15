export interface LocalNestDraft {
  id: string;
  name: string;
  addressRoad: string;
  addressDetail: string | null;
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
}
