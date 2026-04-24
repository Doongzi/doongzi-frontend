import type { ChecklistTabId } from './types';

export const STAGE_INFO: Record<string, { id: ChecklistTabId; name: string }> = {
  PRE: { id: 'before', name: '계약 전' },
  CONTRACT: { id: 'during', name: '계약 중' },
  POST: { id: 'after', name: '계약 후' },
};
