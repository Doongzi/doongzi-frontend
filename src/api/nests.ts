import { apiClient } from './index';
import type {
  ApiEnvelope,
  CreateNestRequest,
  DeleteNestData,
  NestSummary,
  UpdateNestRequest,
} from '../types';

export type ChecklistStatusValue = 'LOCKED' | 'TODO' | 'SUCCESS';

export interface ChecklistStatusItem {
  id: string;
  item_key: string;
  status: ChecklistStatusValue;
}

export interface ChecklistToggleData {
  updated: Array<{ status_id: string; status: ChecklistStatusValue }>;
}

const unwrapResponseData = <T>(response: ApiEnvelope<T>) => {
  if (response.data === null) {
    throw new Error('API response data is missing.');
  }

  return response.data;
};

const unwrapNullableResponseData = <T>(response: ApiEnvelope<T>) => response.data;

export const nestsAPI = {
  list: async (): Promise<NestSummary[]> => {
    const response = await apiClient.get<ApiEnvelope<NestSummary[]>>('/nests');
    return unwrapResponseData(response.data);
  },

  get: async (nestId: string): Promise<NestSummary> => {
    const response = await apiClient.get<ApiEnvelope<NestSummary>>(`/nests/${nestId}`);
    return unwrapResponseData(response.data);
  },

  create: async (payload: CreateNestRequest): Promise<NestSummary> => {
    const response = await apiClient.post<ApiEnvelope<NestSummary>>('/nests', payload);
    return unwrapResponseData(response.data);
  },

  update: async (nestId: string, payload: UpdateNestRequest): Promise<NestSummary> => {
    const response = await apiClient.patch<ApiEnvelope<NestSummary>>(`/nests/${nestId}`, payload);
    return unwrapResponseData(response.data);
  },

  remove: async (nestId: string): Promise<DeleteNestData> => {
    const response = await apiClient.delete<ApiEnvelope<DeleteNestData>>(`/nests/${nestId}`);
    return unwrapNullableResponseData(response.data);
  },

  getChecklist: async (nestId: string): Promise<ChecklistStatusItem[]> => {
    const response = await apiClient.get<ApiEnvelope<ChecklistStatusItem[]>>(
      `/nests/${nestId}/checklist`,
    );
    return unwrapResponseData(response.data);
  },

  toggleChecklistItem: async (
    nestId: string,
    statusId: string,
    status: ChecklistStatusValue,
  ): Promise<ChecklistToggleData> => {
    const response = await apiClient.patch<ApiEnvelope<ChecklistToggleData>>(
      `/nests/${nestId}/checklist/${statusId}`,
      { status },
    );
    return unwrapResponseData(response.data);
  },
};
