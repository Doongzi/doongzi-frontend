import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  createPendingActionMessage,
  resolveChecklistAction,
} from './checklistActions';
import {
  pollRegistryReissueAnalysisUntilSettled as pollRegistryChangeAnalysisUntilSettled,
} from '../../api/analysis';
import { nestLedgerReportPath, nestRegistryLlmReportPath } from '../../routes/paths';
import type { DocumentModalType } from './checklistContent';
import type {
  ChecklistActionButton,
  ActionNotice,
} from './types';

type UseChecklistActionFlowParams = {
  nestId?: string | null;
  setActionNotice: (notice: ActionNotice | null) => void;
};

type RegistryChangeIssueModalState = {
  sourceStatusId: string;
  sourceItemKey?: string;
  initialTaskId?: string;
};

type RegistryChangeResultModalState =
  | {
      kind: 'unchanged';
      taskId: string;
      reportId: string;
      sourceItemKey?: string | null;
      targetItemKey?: string | null;
    }
  | {
      kind: 'changed';
      taskId: string;
      reportId?: string | null;
      sourceItemKey?: string | null;
      targetItemKey?: string | null;
    };

const REGISTRY_CHANGE_ANALYSIS_ITEM_KEYS = new Set([
  'REGISTRY_REANALYZE',
  'REGISTRY_FINAL_ANALYZE',
]);

export default function useChecklistActionFlow({
  nestId,
  setActionNotice,
}: UseChecklistActionFlowParams) {
  const navigate = useNavigate();
  const [isRiskModalOpen, setIsRiskModalOpen] = useState(false);
  const [isDocumentModalOpen, setIsDocumentModalOpen] = useState(false);
  const [documentModalType, setDocumentModalType] = useState<DocumentModalType | null>(null);
  const [documentModalSourceStatusId, setDocumentModalSourceStatusId] = useState<string | null>(null);
  const [registryChangeIssueModal, setRegistryChangeIssueModal] =
    useState<RegistryChangeIssueModalState | null>(null);
  const [registryChangeResultModal, setRegistryChangeResultModal] =
    useState<RegistryChangeResultModalState | null>(null);
  const [isClauseModalOpen, setIsClauseModalOpen] = useState(false);
  const [clauseModalSourceStatusId, setClauseModalSourceStatusId] = useState<string | null>(null);
  const [isInsuranceModalOpen, setIsInsuranceModalOpen] = useState(false);
  const registryChangePollRunRef = useRef(0);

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

  const openRegistryChangeIssueModal = (
    sourceStatusId: string,
    sourceItemKey?: string,
    initialTaskId?: string,
  ) => {
    setActionNotice(null);
    setRegistryChangeIssueModal({
      sourceStatusId,
      sourceItemKey,
      initialTaskId,
    });
  };

  const showPendingActionNotice = (label: string, sourceItemId: string) => {
    setActionNotice({
      kind: 'info',
      message: createPendingActionMessage(label),
      sourceItemId,
    });
  };

  const handleActionButtonClick = async (
    button: ChecklistActionButton,
    sourceStatusId: string,
    sourceItemKey?: string,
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

      if (
        sourceItemKey &&
        REGISTRY_CHANGE_ANALYSIS_ITEM_KEYS.has(sourceItemKey)
      ) {
        const pollRunId = registryChangePollRunRef.current + 1;
        registryChangePollRunRef.current = pollRunId;

        setActionNotice({
          kind: 'info',
          message: '최신 등기부등본의 변동사항을 확인하고 있어요.',
          sourceItemId: sourceStatusId,
        });

        try {
          const status = await pollRegistryChangeAnalysisUntilSettled(
            nestId,
            sourceStatusId,
            {
              shouldContinue: () => registryChangePollRunRef.current === pollRunId,
            },
          );

          if (!status) {
            if (registryChangePollRunRef.current !== pollRunId) {
              return;
            }

            setActionNotice({
              kind: 'info',
              message: '아직 변동사항을 확인하고 있어요. 잠시 후 다시 시도해 주세요.',
              sourceItemId: sourceStatusId,
            });
            return;
          }

          if (status.change_status === 'UNCHANGED' && status.previous_report_id) {
            setActionNotice(null);
            setRegistryChangeResultModal({
              kind: 'unchanged',
              taskId: status.task_id,
              reportId: status.previous_report_id,
              sourceItemKey: status.source_item_key,
              targetItemKey: status.target_item_key,
            });
            return;
          }

          if (status.change_status === 'CHANGED') {
            setActionNotice(null);
            setRegistryChangeResultModal({
              kind: 'changed',
              taskId: status.task_id,
              reportId: status.previous_report_id,
              sourceItemKey: status.source_item_key,
              targetItemKey: status.target_item_key,
            });
            return;
          }

          if (status.issuance_status === 'FAILED') {
            setActionNotice({
              kind: 'error',
              message: '최신 등본 발급에 실패했어요. 다시 진행해 주세요.',
              sourceItemId: sourceStatusId,
            });
            return;
          }

          if (status.ocr_status === 'FAILED' || status.change_status === 'FAILED') {
            setActionNotice({
              kind: 'error',
              message: '등기부등본 변동사항을 확인하지 못했어요. PDF를 다시 업로드하거나 잠시 후 다시 시도해 주세요.',
              sourceItemId: sourceStatusId,
            });
            return;
          }

          setActionNotice({
            kind: 'info',
            message: '아직 변동사항을 확인하고 있어요. 잠시 후 다시 시도해 주세요.',
            sourceItemId: sourceStatusId,
          });
        } catch {
          setActionNotice({
            kind: 'error',
            message: '최신 등기부등본을 찾지 못했어요. 먼저 등기부등본을 발급하거나 업로드해 주세요.',
            sourceItemId: sourceStatusId,
          });
        }
        return;
      }

      const params = new URLSearchParams({
        from: 'checklist',
        statusId: sourceStatusId,
      });
      navigate(`${nestRegistryLlmReportPath(nestId)}?${params.toString()}`);
      return;
    }

    if (action.kind === 'ledgerAnalyze') {
      if (!nestId) {
        showPendingActionNotice('건축물대장 분석', sourceStatusId);
        return;
      }

      const params = new URLSearchParams({
        from: 'checklist',
        statusId: sourceStatusId,
      });
      navigate(`${nestLedgerReportPath(nestId)}?${params.toString()}`);
      return;
    }

    if (action.kind === 'registryChangeIssue') {
      openRegistryChangeIssueModal(sourceStatusId, sourceItemKey);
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

  const closeRegistryChangeIssueModal = () => {
    setRegistryChangeIssueModal(null);
  };

  const closeRegistryChangeResultModal = () => {
    setRegistryChangeResultModal(null);
  };

  const confirmRegistryChangeResultModal = () => {
    if (!nestId || !registryChangeResultModal) return;

    const params = new URLSearchParams({
      source:
        registryChangeResultModal.kind === 'unchanged'
          ? 'registry-change-unchanged'
          : 'registry-change-changed',
      registryTaskId: registryChangeResultModal.taskId,
    });

    if (registryChangeResultModal.sourceItemKey) {
      params.set('sourceItemKey', registryChangeResultModal.sourceItemKey);
    }

    if (registryChangeResultModal.targetItemKey) {
      params.set('targetItemKey', registryChangeResultModal.targetItemKey);
    }

    if (registryChangeResultModal.kind === 'unchanged') {
      params.set('reportId', registryChangeResultModal.reportId);
    }

    if (
      registryChangeResultModal.kind === 'changed' &&
      registryChangeResultModal.reportId
    ) {
      params.set('previousReportId', registryChangeResultModal.reportId);
    }

    setRegistryChangeResultModal(null);
    navigate(`${nestRegistryLlmReportPath(nestId)}?${params.toString()}`);
  };

  const closeInsuranceModal = () => {
    setIsInsuranceModalOpen(false);
  };

  return {
    isRiskModalOpen,
    isDocumentModalOpen,
    documentModalType,
    documentModalSourceStatusId,
    registryChangeIssueModal,
    registryChangeResultModal,
    isClauseModalOpen,
    clauseModalSourceStatusId,
    isInsuranceModalOpen,
    handleActionButtonClick,
    openDocumentModal,
    openRegistryChangeIssueModal,
    openClauseModal,
    closeRiskModal,
    closeDocumentModal,
    closeRegistryChangeIssueModal,
    closeRegistryChangeResultModal,
    confirmRegistryChangeResultModal,
    closeClauseModal,
    closeInsuranceModal,
  };
}
