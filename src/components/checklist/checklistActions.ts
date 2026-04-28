import { DOCUMENT_MODAL_TYPES, type DocumentModalType } from './checklistContent';
import type { ChecklistActionButton, DocumentActionMode } from './types';

export type ResolvedChecklistAction =
  | { kind: 'external'; url: string }
  | { kind: 'insurance' }
  | { kind: 'risk' }
  | { kind: 'clauseAnalyze' }
  | { kind: 'document'; docType: DocumentModalType; mode: DocumentActionMode }
  | { kind: 'pending'; label: string };

export const createPendingActionMessage = (label: string) =>
  `${label} 기능은 아직 연결 전입니다.`;

export const resolveChecklistAction = (
  button: ChecklistActionButton,
): ResolvedChecklistAction => {
  switch (button.actionId) {
    case 'insurance':
      return { kind: 'insurance' };
    case 'risk':
      return { kind: 'risk' };
    case 'registryIssue':
      return { kind: 'document', docType: DOCUMENT_MODAL_TYPES.registry, mode: 'issuance' };
    case 'registryAnalysis':
    case 'registry':
      return { kind: 'document', docType: DOCUMENT_MODAL_TYPES.registry, mode: 'analysis' };
    case 'building':
      return { kind: 'document', docType: DOCUMENT_MODAL_TYPES.building, mode: 'analysis' };
    case 'contractAnalyze':
      return { kind: 'clauseAnalyze' };
    default:
      if (button.url) {
        return { kind: 'external', url: button.url };
      }
      return { kind: 'pending', label: button.label };
  }
};
