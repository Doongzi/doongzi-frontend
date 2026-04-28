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
  const [documentModalSourceStatusId, setDocumentModalSourceStatusId] = useState<string | null>(null);
  const [isClauseModalOpen, setIsClauseModalOpen] = useState(false);
  const [clauseModalSourceStatusId, setClauseModalSourceStatusId] = useState<string | null>(null);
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
    sourceStatusId: string | null = null,
  ) => {
    setActionNotice(null);
    setDocumentModalType(docType);
    setDocumentModalMode(mode);
    setDocumentModalSourceStatusId(sourceStatusId);
    setIsDocumentModalOpen(true);
  };

  const openClauseModal = (sourceStatusId: string | null = null) => {
    setActionNotice(null);
    setClauseModalSourceStatusId(sourceStatusId);
    setIsClauseModalOpen(true);
  };

  const showPendingActionNotice = (label: string, sourceItemId: string) => {
    setActionNotice({
      kind: 'info',
      message: createPendingActionMessage(label),
      sourceItemId,
    });
  };

  const handleActionButtonClick = (
    button: ChecklistActionButton,
    sourceStatusId: string,
  ) => {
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
      openDocumentModal(action.docType, action.mode, sourceStatusId);
      return;
    }

    if (action.kind === 'clauseAnalyze') {
      openClauseModal(sourceStatusId);
      return;
    }

    showPendingActionNotice(action.label, sourceStatusId);
  };

  const closeRiskModal = () => {
    setIsRiskModalOpen(false);
  };

  const closeDocumentModal = () => {
    setIsDocumentModalOpen(false);
  };

  const closeClauseModal = () => {
    setIsClauseModalOpen(false);
  };

  const closeInsuranceModal = () => {
    setIsInsuranceModalOpen(false);
  };

  return {
    isRiskModalOpen,
    isDocumentModalOpen,
    documentModalType,
    documentModalMode,
    documentModalSourceStatusId,
    isClauseModalOpen,
    clauseModalSourceStatusId,
    isInsuranceModalOpen,
    handleActionButtonClick,
    openDocumentModal,
    openClauseModal,
    closeRiskModal,
    closeDocumentModal,
    closeClauseModal,
    closeInsuranceModal,
  };
}
