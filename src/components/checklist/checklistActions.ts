import {
  ACTION_LABELS,
  DOCUMENT_MODAL_TYPES,
  type DocumentModalType,
} from './checklistContent';
import type { ChecklistActionButton } from './types';

export type ResolvedChecklistAction =
  | { kind: 'external'; url: string }
  | { kind: 'insurance' }
  | { kind: 'risk' }
  | { kind: 'document'; docType: DocumentModalType }
  | { kind: 'pending'; label: string };

export const createPendingActionMessage = (label: string) =>
  `${label} ${ACTION_LABELS.pendingSuffix}`;

export const resolveChecklistAction = (
  button: ChecklistActionButton,
): ResolvedChecklistAction => {
  if (button.url) {
    return { kind: 'external', url: button.url };
  }

  if (button.label === ACTION_LABELS.insurance) {
    return { kind: 'insurance' };
  }

  if (button.label === ACTION_LABELS.risk) {
    return { kind: 'risk' };
  }

  if (button.label === ACTION_LABELS.registry) {
    return {
      kind: 'document',
      docType: DOCUMENT_MODAL_TYPES.registry,
    };
  }

  if (button.label === ACTION_LABELS.contract) {
    return {
      kind: 'document',
      docType: DOCUMENT_MODAL_TYPES.contract,
    };
  }

  if (button.label === ACTION_LABELS.building) {
    return {
      kind: 'document',
      docType: DOCUMENT_MODAL_TYPES.building,
    };
  }

  return {
    kind: 'pending',
    label: button.label,
  };
};
