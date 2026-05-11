import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  createPendingActionMessage,
  resolveChecklistAction,
} from './checklistActions';
import { nestRegistryLlmReportPath } from '../../routes/paths';
import type { DocumentModalType } from './checklistContent';
import type {
  ChecklistActionButton,
  ActionNotice,
} from './types';

type UseChecklistActionFlowParams = {
  nestId?: string | null;
  setActionNotice: (notice: ActionNotice | null) => void;
};

export default function useChecklistActionFlow({
  nestId,
  setActionNotice,
}: UseChecklistActionFlowParams) {
  const navigate = useNavigate();
  const [isRiskModalOpen, setIsRiskModalOpen] = useState(false);
  const [isDocumentModalOpen, setIsDocumentModalOpen] = useState(false);
  const [documentModalType, setDocumentModalType] = useState<DocumentModalType | null>(null);
  const [documentModalSourceStatusId, setDocumentModalSourceStatusId] = useState<string | null>(null);
  const [isRegistryReissueModalOpen, setIsRegistryReissueModalOpen] = useState(false);
  const [registryReissueSourceStatusId, setRegistryReissueSourceStatusId] = useState<string | null>(null);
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
    sourceStatusId: string | null = null,
  ) => {
    setActionNotice(null);
    setDocumentModalType(docType);
    setDocumentModalSourceStatusId(sourceStatusId);
    setIsDocumentModalOpen(true);
  };

  const openClauseModal = (sourceStatusId: string | null = null) => {
    setActionNotice(null);
    setClauseModalSourceStatusId(sourceStatusId);
    setIsClauseModalOpen(true);
  };

  const openRegistryReissueModal = (sourceStatusId: string) => {
    setActionNotice(null);
    setRegistryReissueSourceStatusId(sourceStatusId);
    setIsRegistryReissueModalOpen(true);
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
      openDocumentModal(action.docType, sourceStatusId);
      return;
    }

    if (action.kind === 'registryLlm') {
      if (!nestId) {
        showPendingActionNotice('등기부등본 분석', sourceStatusId);
        return;
      }

      const params = new URLSearchParams({
        from: 'checklist',
        statusId: sourceStatusId,
      });
      navigate(`${nestRegistryLlmReportPath(nestId)}?${params.toString()}`);
      return;
    }

    if (action.kind === 'registryReissue') {
      openRegistryReissueModal(sourceStatusId);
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

  const closeRegistryReissueModal = () => {
    setIsRegistryReissueModalOpen(false);
  };

  const closeInsuranceModal = () => {
    setIsInsuranceModalOpen(false);
  };

  return {
    isRiskModalOpen,
    isDocumentModalOpen,
    documentModalType,
    documentModalSourceStatusId,
    isRegistryReissueModalOpen,
    registryReissueSourceStatusId,
    isClauseModalOpen,
    clauseModalSourceStatusId,
    isInsuranceModalOpen,
    handleActionButtonClick,
    openDocumentModal,
    openClauseModal,
    closeRiskModal,
    closeDocumentModal,
    closeRegistryReissueModal,
    closeClauseModal,
    closeInsuranceModal,
  };
}
