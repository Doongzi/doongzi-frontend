import {
  ACTION_LABELS,
  DOCUMENT_MODAL_TYPES,
  type DocumentModalType,
} from './checklistContent';
import type {
  ChecklistActionButton,
  ChecklistActionId,
  DocumentActionMode,
} from './types';

export type ResolvedChecklistAction =
  | { kind: 'external'; url: string }
  | { kind: 'insurance' }
  | { kind: 'risk' }
  | { kind: 'document'; docType: DocumentModalType; mode: DocumentActionMode }
  | { kind: 'pending'; label: string };

export const createPendingActionMessage = (label: string) =>
  `${label} ${ACTION_LABELS.pendingSuffix}`;

const resolveActionId = (button: ChecklistActionButton): ChecklistActionId | null => {
  if (button.actionId) {
    return button.actionId;
  }

  if (button.label === ACTION_LABELS.insurance) {
    return 'insurance';
  }

  if (button.label === ACTION_LABELS.risk) {
    return 'risk';
  }

  if (button.label === ACTION_LABELS.registryIssue) {
    return 'registryIssue';
  }

  if (button.label === ACTION_LABELS.registry) {
    return 'registry';
  }

  if (button.label === ACTION_LABELS.contract) {
    return 'contract';
  }

  if (button.label === ACTION_LABELS.building) {
    return 'building';
  }

  return null;
};

export const resolveChecklistAction = (
  button: ChecklistActionButton,
): ResolvedChecklistAction => {
  const actionId = resolveActionId(button);

  if (!actionId && button.url) {
    return { kind: 'external', url: button.url };
  }

  if (actionId === 'insurance') {
    return { kind: 'insurance' };
  }

  if (actionId === 'risk') {
    return { kind: 'risk' };
  }

  if (actionId === 'registryIssue') {
    return {
      kind: 'document',
      docType: DOCUMENT_MODAL_TYPES.registry,
      mode: 'issuance',
    };
  }

  if (actionId === 'registry') {
    return {
      kind: 'document',
      docType: DOCUMENT_MODAL_TYPES.registry,
      mode: 'analysis',
    };
  }

  if (actionId === 'contract') {
    return {
      kind: 'document',
      docType: DOCUMENT_MODAL_TYPES.contract,
      mode: 'analysis',
    };
  }

  if (actionId === 'building') {
    return {
      kind: 'document',
      docType: DOCUMENT_MODAL_TYPES.building,
      mode: 'analysis',
    };
  }

  return {
    kind: 'pending',
    label: button.label,
  };
};
