import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { analysisAPI } from '../api/analysis';
import { nestsAPI } from '../api/nests';
import ChecklistItemSection from '../components/checklist/ChecklistItemSection';
import ChecklistSummaryPanel from '../components/checklist/ChecklistSummaryPanel';
import {
  DOCUMENT_MODAL_TYPES,
  type DocumentModalType,
} from '../components/checklist/checklistContent';
import {
  CHECKLIST_CARD_SHELL_STYLE,
  CHECKLIST_CONTENT_WRAPPER_STYLE,
  CHECKLIST_ITEM_COLORS,
  CHECKLIST_ITEM_LIST_STYLE,
  CHECKLIST_PAGE_SHELL_STYLE,
  CHECKLIST_SUMMARY_COLORS,
} from '../components/checklist/checklistTheme';
import useChecklistActionFlow from '../components/checklist/useChecklistActionFlow';
import useChecklistPageState from '../components/checklist/useChecklistPageState';
import Navigation from '../components/common/Navigation';
import ClauseAnalysisModal from '../components/common/ClauseAnalysisModal';
import ConfirmModal from '../components/common/ConfirmModal';
import DocumentAnalysisModal from '../components/common/DocumentAnalysisModal';
import InsuranceCheckModal from '../components/common/InsuranceCheckModal';
import RegistryChangeIssueModal from '../components/common/RegistryChangeIssueModal';
import RiskAnalysisModal from '../components/common/RiskAnalysisModal';
import NestDetailModal from '../components/nest/NestDetailModal';
import { useNest } from '../context/NestContext';
import type { AnalysisDocumentType } from '../types/analysis';
import type { IssuanceStatus, NestSummary } from '../types/profile';

type LinkedDocumentTaskState = {
  modalType: DocumentModalType;
  taskId: string;
  status: IssuanceStatus | null;
  hasFile: boolean;
  fileUrl: string | null;
  isRefreshing: boolean;
};

const DOCUMENT_MODAL_ANALYSIS_TYPES: Partial<
  Record<DocumentModalType, AnalysisDocumentType>
> = {
  [DOCUMENT_MODAL_TYPES.registry]: 'registry',
  [DOCUMENT_MODAL_TYPES.building]: 'ledger',
};

export default function ChecklistPage() {
  const { nestId } = useParams<{ nestId: string }>();
  const { selectNest } = useNest();
  const navigate = useNavigate();

  useEffect(() => {
    if (nestId) {
      selectNest(nestId);
    }
  }, [nestId, selectNest]);

  const [isNestDetailModalOpen, setIsNestDetailModalOpen] = useState(false);
  const [nestName, setNestName] = useState('');
  const [nestRegistryStatus, setNestRegistryStatus] = useState<IssuanceStatus | null>(null);
  const [nestLedgerStatus, setNestLedgerStatus] = useState<IssuanceStatus | null>(null);
  const [nestRegistryTaskId, setNestRegistryTaskId] = useState<string | null>(null);
  const [nestLedgerTaskId, setNestLedgerTaskId] = useState<string | null>(null);
  const [nestRegistryHasFile, setNestRegistryHasFile] = useState(false);
  const [nestLedgerHasFile, setNestLedgerHasFile] = useState(false);
  const [nestRegistryFileUrl, setNestRegistryFileUrl] = useState<string | null>(null);
  const [nestLedgerFileUrl, setNestLedgerFileUrl] = useState<string | null>(null);
  const [isDocumentSummaryRefreshing, setIsDocumentSummaryRefreshing] = useState(false);
  const [linkedDocumentTask, setLinkedDocumentTask] =
    useState<LinkedDocumentTaskState | null>(null);
  const documentIssuanceUpdateRef = useRef(0);

  const applyNestSummary = useCallback((data: NestSummary) => {
    setNestName(data.name);
    setNestRegistryTaskId(data.latest_registry_task_id ?? null);
    setNestLedgerTaskId(data.latest_ledger_task_id ?? null);
    setNestRegistryStatus(data.latest_registry_status ?? null);
    setNestLedgerStatus(data.latest_ledger_status ?? null);
    setNestRegistryHasFile(data.has_registry_file ?? false);
    setNestLedgerHasFile(data.has_ledger_file ?? false);
    setNestRegistryFileUrl(data.latest_registry_file_url ?? null);
    setNestLedgerFileUrl(data.latest_ledger_file_url ?? null);
  }, []);

  const refreshNestSummary = useCallback(async () => {
    if (!nestId) return;
    const data = await nestsAPI.get(nestId);
    applyNestSummary(data);
  }, [applyNestSummary, nestId]);

  useEffect(() => {
    if (!nestId) return;

    let cancelled = false;

    nestsAPI.get(nestId)
      .then((data) => {
        if (cancelled) return;

        applyNestSummary(data);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [nestId]);

  const {
    activeTab,
    setActiveTab,
    checklist,
    expandedItems,
    currentTab,
    currentTabItems,
    currentTabCompleted,
    currentTabProgress,
    isAllCompleted,
    actionNotice,
    setActionNotice,
    toggleItem,
    toggleSubItem,
    markItemSuccess,
    markItemSuccessByKey,
    refreshChecklist,
    isGroupCompleted,
    toggleExpand,
  } = useChecklistPageState({
    nestId: nestId ?? null,
  });

  const {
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
    closeClauseModal,
    closeRiskModal,
    closeDocumentModal,
    closeRegistryChangeIssueModal,
    closeRegistryChangeResultModal,
    confirmRegistryChangeResultModal,
    closeInsuranceModal,
  } = useChecklistActionFlow({
    nestId: nestId ?? null,
    setActionNotice,
  });

  const documentModalFallbackItemKey =
    documentModalType === DOCUMENT_MODAL_TYPES.registry
      ? 'REGISTRY_ISSUE'
      : documentModalType === DOCUMENT_MODAL_TYPES.building
        ? 'BUILDING_ISSUE'
        : null;
  const currentDocumentModalTaskId =
    documentModalType === DOCUMENT_MODAL_TYPES.registry
      ? nestRegistryTaskId
      : documentModalType === DOCUMENT_MODAL_TYPES.building
        ? nestLedgerTaskId
        : null;
  const activeLinkedDocumentTask =
    linkedDocumentTask !== null &&
    documentModalType === linkedDocumentTask.modalType
      ? linkedDocumentTask
      : null;
  const displayedDocumentModalTaskId =
    activeLinkedDocumentTask?.taskId ?? currentDocumentModalTaskId;
  const displayedDocumentModalStatus =
    activeLinkedDocumentTask
      ? activeLinkedDocumentTask.status
      : documentModalType === DOCUMENT_MODAL_TYPES.registry
        ? nestRegistryStatus
        : documentModalType === DOCUMENT_MODAL_TYPES.building
          ? nestLedgerStatus
          : null;
  const displayedDocumentModalHasFile =
    activeLinkedDocumentTask
      ? activeLinkedDocumentTask.hasFile
      : documentModalType === DOCUMENT_MODAL_TYPES.registry
        ? nestRegistryHasFile
        : documentModalType === DOCUMENT_MODAL_TYPES.building
          ? nestLedgerHasFile
          : false;
  const displayedDocumentModalFileUrl =
    activeLinkedDocumentTask
      ? activeLinkedDocumentTask.fileUrl
      : documentModalType === DOCUMENT_MODAL_TYPES.registry
        ? nestRegistryFileUrl
        : documentModalType === DOCUMENT_MODAL_TYPES.building
          ? nestLedgerFileUrl
          : null;

  useEffect(() => {
    if (!linkedDocumentTask || !nestId) return;
    if (!linkedDocumentTask.isRefreshing) return;

    const analysisType = DOCUMENT_MODAL_ANALYSIS_TYPES[linkedDocumentTask.modalType];
    if (!analysisType) {
      setLinkedDocumentTask((current) =>
        current?.taskId === linkedDocumentTask.taskId
          ? { ...current, isRefreshing: false }
          : current,
      );
      return;
    }

    let cancelled = false;

    analysisAPI.getIssuanceStatus(nestId, analysisType, linkedDocumentTask.taskId)
      .then((status) => {
        if (cancelled) return;

        setLinkedDocumentTask((current) =>
          current?.taskId === linkedDocumentTask.taskId
            ? {
                ...current,
                status: status.status,
                hasFile: Boolean(status.file_url),
                fileUrl: status.file_url,
                isRefreshing: false,
              }
            : current,
        );
      })
      .catch(() => {
        if (cancelled) return;

        setLinkedDocumentTask((current) =>
          current?.taskId === linkedDocumentTask.taskId
            ? { ...current, isRefreshing: false }
            : current,
        );
      });

    return () => {
      cancelled = true;
    };
  }, [linkedDocumentTask, nestId]);

  useEffect(() => {
    if (!isDocumentModalOpen || !nestId) return;

    let cancelled = false;
    const updateVersion = documentIssuanceUpdateRef.current;
    setIsDocumentSummaryRefreshing(true);

    nestsAPI.get(nestId)
      .then((data) => {
        if (cancelled) return;
        if (documentIssuanceUpdateRef.current !== updateVersion) return;

        applyNestSummary(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setIsDocumentSummaryRefreshing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [applyNestSummary, documentModalType, isDocumentModalOpen, nestId]);

  const [searchParams, setSearchParams] = useSearchParams();
  const lastHandledActionKey = useRef<string | null>(null);

  useEffect(() => {
    const action = searchParams.get('action');
    if (
      action !== 'registryIssue' &&
      action !== 'buildingIssue' &&
      action !== 'registryChangeIssue'
    ) {
      return;
    }

    const actionKey = searchParams.toString();
    if (lastHandledActionKey.current === actionKey) return;
    lastHandledActionKey.current = actionKey;

    if (action === 'registryIssue' || action === 'buildingIssue') {
      const modalType = action === 'registryIssue'
        ? DOCUMENT_MODAL_TYPES.registry
        : DOCUMENT_MODAL_TYPES.building;
      const taskId = searchParams.get('taskId');

      setLinkedDocumentTask(
        taskId
          ? {
              modalType,
              taskId,
              status: null,
              hasFile: false,
              fileUrl: null,
              isRefreshing: true,
            }
          : null,
      );
      openDocumentModal(modalType);
    }

    if (action === 'registryChangeIssue') {
      setLinkedDocumentTask(null);
      const sourceStatusId = searchParams.get('sourceStatusId');
      if (sourceStatusId) {
        openRegistryChangeIssueModal(
          sourceStatusId,
          searchParams.get('sourceItemKey') ?? undefined,
          searchParams.get('taskId') ?? undefined,
        );
      }
    }

    const next = new URLSearchParams(searchParams);
    next.delete('action');
    next.delete('taskId');
    next.delete('sourceStatusId');
    next.delete('sourceItemKey');
    setSearchParams(next, { replace: true });
  }, [
    searchParams,
    setSearchParams,
    openDocumentModal,
    openRegistryChangeIssueModal,
  ]);

  return (
    <div style={CHECKLIST_PAGE_SHELL_STYLE}>
      <Navigation
        nestName={nestName || undefined}
        onNestNameClick={nestName ? () => setIsNestDetailModalOpen(true) : undefined}
      />

      <div style={CHECKLIST_CONTENT_WRAPPER_STYLE}>
        <div style={CHECKLIST_CARD_SHELL_STYLE}>
          <ChecklistSummaryPanel
            activeTab={activeTab}
            tabs={checklist.map((tab) => ({ id: tab.id, name: tab.name }))}
            currentTabCompleted={currentTabCompleted}
            currentTabItems={currentTabItems}
            currentTabProgress={currentTabProgress}
            isAllCompleted={isAllCompleted}
            onTabChange={setActiveTab}
            colors={CHECKLIST_SUMMARY_COLORS}
          />

          <div style={CHECKLIST_ITEM_LIST_STYLE}>
            {currentTab?.items.map((item) => (
              <ChecklistItemSection
                key={item.id}
                item={item}
                isExpanded={expandedItems.has(item.id)}
                expandedItems={expandedItems}
                groupCompleted={isGroupCompleted(item)}
                actionNotice={actionNotice}
                onToggleExpand={toggleExpand}
                onToggleItem={toggleItem}
                onToggleSubItem={toggleSubItem}
                onActionButtonClick={handleActionButtonClick}
                colors={CHECKLIST_ITEM_COLORS}
              />
            ))}
          </div>
        </div>
      </div>

      <RiskAnalysisModal isOpen={isRiskModalOpen} onClose={closeRiskModal} />

      <DocumentAnalysisModal
        isOpen={isDocumentModalOpen}
        onClose={() => {
          setLinkedDocumentTask(null);
          closeDocumentModal();
        }}
        docType={documentModalType ?? DOCUMENT_MODAL_TYPES.registry}
        nestId={nestId ?? null}
        isIssuanceSummaryRefreshing={
          isDocumentSummaryRefreshing ||
          Boolean(activeLinkedDocumentTask?.isRefreshing)
        }
        currentIssuanceStatus={displayedDocumentModalStatus}
        hasFile={displayedDocumentModalHasFile}
        existingFileUrl={displayedDocumentModalFileUrl}
        currentTaskId={displayedDocumentModalTaskId}
        onIssuanceTaskCreated={(taskId, status) => {
          if (!documentModalType) return;
          setLinkedDocumentTask(null);
          documentIssuanceUpdateRef.current += 1;
          if (documentModalType === DOCUMENT_MODAL_TYPES.registry) {
            setNestRegistryTaskId(taskId);
            setNestRegistryStatus(status);
          } else if (documentModalType === DOCUMENT_MODAL_TYPES.building) {
            setNestLedgerTaskId(taskId);
            setNestLedgerStatus(status);
          }
        }}
        onIssuanceComplete={
          documentModalSourceStatusId
            ? () => {
                markItemSuccess(documentModalSourceStatusId);
                void refreshNestSummary();
              }
            : documentModalFallbackItemKey
              ? () => {
                  markItemSuccessByKey(documentModalFallbackItemKey);
                  void refreshNestSummary();
                }
              : undefined
        }
      />

      <ClauseAnalysisModal
        isOpen={isClauseModalOpen}
        onClose={closeClauseModal}
        nestId={nestId ?? null}
        onAnalysisComplete={
          clauseModalSourceStatusId
            ? () => markItemSuccess(clauseModalSourceStatusId)
            : undefined
        }
      />

      <RegistryChangeIssueModal
        isOpen={Boolean(registryChangeIssueModal)}
        onClose={closeRegistryChangeIssueModal}
        nestId={nestId ?? null}
        sourceStatusId={registryChangeIssueModal?.sourceStatusId ?? null}
        sourceItemKey={registryChangeIssueModal?.sourceItemKey ?? null}
        initialTaskId={registryChangeIssueModal?.initialTaskId ?? null}
        onSettled={() => {
          refreshChecklist();
          void refreshNestSummary();
        }}
      />

      <ConfirmModal
        isOpen={Boolean(registryChangeResultModal)}
        title={
          registryChangeResultModal?.kind === 'changed'
            ? '새 변동사항이 있어요'
            : '변동사항이 없어요'
        }
        message={
          registryChangeResultModal?.kind === 'changed'
            ? '최신 등기부등본에서 달라진 내용이 확인됐어요. 최신 등본 기준으로 새 분석을 진행할 수 있어요.'
            : '최신 등기부등본에서 이전 분석 때와 달라진 내용을 찾지 못했어요. 기존 분석 결과를 그대로 확인할 수 있어요.'
        }
        confirmLabel={
          registryChangeResultModal?.kind === 'changed'
            ? '최신 등본 분석하기'
            : '기존 분석 결과 보기'
        }
        cancelLabel="닫기"
        onConfirm={confirmRegistryChangeResultModal}
        onCancel={closeRegistryChangeResultModal}
      />

      <InsuranceCheckModal
        isOpen={isInsuranceModalOpen}
        nestId={nestId ?? null}
        onClose={closeInsuranceModal}
      />

      <NestDetailModal
        isOpen={isNestDetailModalOpen}
        nestId={nestId ?? null}
        onClose={() => setIsNestDetailModalOpen(false)}
        onUpdated={(updated) => {
          applyNestSummary(updated);
        }}
        onDeleted={() => {
          navigate('/nests');
        }}
        onIssuanceRequest={(docType) => {
          openDocumentModal(
            docType === 'registry'
              ? DOCUMENT_MODAL_TYPES.registry
              : DOCUMENT_MODAL_TYPES.building,
          );
        }}
      />
    </div>
  );
}
