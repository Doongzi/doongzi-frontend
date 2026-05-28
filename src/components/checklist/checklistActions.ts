import { DOCUMENT_MODAL_TYPES, type DocumentModalType } from './checklistContent';
import type { ChecklistActionButton } from './types';

export type ResolvedChecklistAction =
  | { kind: 'external'; url: string }
  | { kind: 'insurance' }
  | { kind: 'risk' }
  | { kind: 'clauseAnalyze' }
  | { kind: 'registryLlm' }
  | { kind: 'ledgerAnalyze' }
  | { kind: 'registryChangeIssue' }
  | { kind: 'document'; docType: DocumentModalType }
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
      return { kind: 'document', docType: DOCUMENT_MODAL_TYPES.registry };
    case 'registryLlm':
      return { kind: 'registryLlm' };
    case 'registryChangeIssue':
      return { kind: 'registryChangeIssue' };
    case 'registry':
      return { kind: 'document', docType: DOCUMENT_MODAL_TYPES.registry };
    case 'building':
      return { kind: 'document', docType: DOCUMENT_MODAL_TYPES.building };
    case 'ledgerAnalyze':
      return { kind: 'ledgerAnalyze' };
    case 'contractAnalyze':
      return { kind: 'clauseAnalyze' };
    default:
      if (button.url) {
        return { kind: 'external', url: button.url };
      }
      return { kind: 'pending', label: button.label };
  }
};
