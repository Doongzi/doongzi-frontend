import { useState } from 'react';
import {
  createPendingActionMessage,
  resolveChecklistAction,
} from './checklistActions';
import type { DocumentModalType } from './checklistContent';
import type {
  ChecklistActionButton,
  ActionNotice,
  DocumentActionMode,
} from './types';

type UseChecklistActionFlowParams = {
  setActionNotice: (notice: ActionNotice | null) => void;
};

export default function useChecklistActionFlow({
  setActionNotice,
}: UseChecklistActionFlowParams) {
  const [isRiskModalOpen, setIsRiskModalOpen] = useState(false);
  const [isDocumentModalOpen, setIsDocumentModalOpen] = useState(false);
  const [documentModalType, setDocumentModalType] = useState<DocumentModalType | null>(null);
  const [documentModalMode, setDocumentModalMode] = useState<DocumentActionMode>('analysis');
  const [isInsuranceModalOpen, setIsInsuranceModalOpen] = useState(false);

  const openInsuranceModal = () => {
    setActionNotice(null);
    setIsInsuranceModalOpen(true);
  };

  const openRiskModal = () => {
    setActionNotice(null);
    setIsRiskModalOpen(true);
  };

  const openDocumentModal = (
    docType: DocumentModalType,
    mode: DocumentActionMode = 'analysis',
  ) => {
    setActionNotice(null);
    setDocumentModalType(docType);
    setDocumentModalMode(mode);
    setIsDocumentModalOpen(true);
  };

  const showPendingActionNotice = (label: string) => {
    setActionNotice({
      kind: 'info',
      message: createPendingActionMessage(label),
    });
  };

  const handleActionButtonClick = (button: ChecklistActionButton) => {
    const action = resolveChecklistAction(button);

    if (action.kind === 'external') {
      window.open(action.url, '_blank');
      return;
    }

    if (action.kind === 'insurance') {
      openInsuranceModal();
      return;
    }

    if (action.kind === 'risk') {
      openRiskModal();
      return;
    }

    if (action.kind === 'document') {
      openDocumentModal(action.docType, action.mode);
      return;
    }

    showPendingActionNotice(action.label);
  };

  const closeRiskModal = () => {
    setIsRiskModalOpen(false);
  };

  const closeDocumentModal = () => {
    setIsDocumentModalOpen(false);
    setDocumentModalType(null);
    setDocumentModalMode('analysis');
  };

  const closeInsuranceModal = () => {
    setIsInsuranceModalOpen(false);
  };

  return {
    isRiskModalOpen,
    isDocumentModalOpen,
    documentModalType,
    documentModalMode,
    isInsuranceModalOpen,
    handleActionButtonClick,
    openDocumentModal,
    closeRiskModal,
    closeDocumentModal,
    closeInsuranceModal,
  };
}
