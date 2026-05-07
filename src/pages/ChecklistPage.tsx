import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { nestsAPI } from '../api/nests';
import ChecklistItemSection from '../components/checklist/ChecklistItemSection';
import ChecklistSummaryPanel from '../components/checklist/ChecklistSummaryPanel';
import { DOCUMENT_MODAL_TYPES, type DocumentModalType } from '../components/checklist/checklistContent';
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
import DocumentAnalysisModal from '../components/common/DocumentAnalysisModal';
import InsuranceCheckModal from '../components/common/InsuranceCheckModal';
import RiskAnalysisModal from '../components/common/RiskAnalysisModal';
import NestDetailModal from '../components/nest/NestDetailModal';
import { useNest } from '../context/NestContext';
import type { IssuanceStatus } from '../types/profile';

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
  const [nestRegistryHasFile, setNestRegistryHasFile] = useState(false);
  const [nestLedgerHasFile, setNestLedgerHasFile] = useState(false);
  const [nestRegistryFileUrl, setNestRegistryFileUrl] = useState<string | null>(null);
  const [nestLedgerFileUrl, setNestLedgerFileUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!nestId) return;

    let cancelled = false;

    nestsAPI.get(nestId)
      .then((data) => {
        if (cancelled) return;

        setNestName(data.name);
        setNestRegistryStatus(data.latest_registry_status ?? null);
        setNestLedgerStatus(data.latest_ledger_status ?? null);
        setNestRegistryHasFile(data.has_registry_file ?? false);
        setNestLedgerHasFile(data.has_ledger_file ?? false);
        setNestRegistryFileUrl(data.latest_registry_file_url ?? null);
        setNestLedgerFileUrl(data.latest_ledger_file_url ?? null);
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
    isClauseModalOpen,
    clauseModalSourceStatusId,
    isInsuranceModalOpen,
    handleActionButtonClick,
    openDocumentModal,
    closeClauseModal,
    closeRiskModal,
    closeDocumentModal,
    closeInsuranceModal,
  } = useChecklistActionFlow({
    nestId: nestId ?? null,
    setActionNotice,
  });

  const [documentModalTask, setDocumentModalTask] = useState<{
    docType: DocumentModalType;
    sourceStatusId: string | null;
    taskId: string;
  } | null>(null);
  const documentModalFallbackItemKey =
    documentModalType === DOCUMENT_MODAL_TYPES.registry
      ? 'REGISTRY_ISSUE'
      : documentModalType === DOCUMENT_MODAL_TYPES.building
        ? 'BUILDING_ISSUE'
        : null;
  const currentDocumentModalTaskId =
    documentModalTask?.docType === documentModalType &&
    documentModalTask.sourceStatusId === documentModalSourceStatusId
      ? documentModalTask.taskId
      : null;

  useEffect(() => {
    setDocumentModalTask(null);
  }, [nestId]);

  useEffect(() => {
    if (isDocumentModalOpen || !nestId) return;

    let cancelled = false;

    nestsAPI.get(nestId)
      .then((data) => {
        if (cancelled) return;

        setNestRegistryStatus(data.latest_registry_status ?? null);
        setNestLedgerStatus(data.latest_ledger_status ?? null);
        setNestRegistryHasFile(data.has_registry_file ?? false);
        setNestLedgerHasFile(data.has_ledger_file ?? false);
        setNestRegistryFileUrl(data.latest_registry_file_url ?? null);
        setNestLedgerFileUrl(data.latest_ledger_file_url ?? null);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isDocumentModalOpen, nestId]);

  const [searchParams, setSearchParams] = useSearchParams();
  const autoActionHandled = useRef(false);

  useEffect(() => {
    if (autoActionHandled.current) return;

    const action = searchParams.get('action');
    if (action !== 'registryIssue' && action !== 'buildingIssue') return;

    autoActionHandled.current = true;
    openDocumentModal(
      action === 'registryIssue'
        ? DOCUMENT_MODAL_TYPES.registry
        : DOCUMENT_MODAL_TYPES.building,
    );

    const next = new URLSearchParams(searchParams);
    next.delete('action');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, openDocumentModal]);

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
        onClose={closeDocumentModal}
        docType={documentModalType ?? DOCUMENT_MODAL_TYPES.registry}
        nestId={nestId ?? null}
        currentIssuanceStatus={
          documentModalType === DOCUMENT_MODAL_TYPES.registry
            ? nestRegistryStatus
            : documentModalType === DOCUMENT_MODAL_TYPES.building
              ? nestLedgerStatus
              : null
        }
        hasFile={
          documentModalType === DOCUMENT_MODAL_TYPES.registry
            ? nestRegistryHasFile
            : documentModalType === DOCUMENT_MODAL_TYPES.building
              ? nestLedgerHasFile
              : false
        }
        existingFileUrl={
          documentModalType === DOCUMENT_MODAL_TYPES.registry
            ? nestRegistryFileUrl
            : documentModalType === DOCUMENT_MODAL_TYPES.building
              ? nestLedgerFileUrl
              : null
        }
        currentTaskId={currentDocumentModalTaskId}
        onIssuanceTaskCreated={(taskId) => {
          if (!documentModalType) return;
          setDocumentModalTask({
            docType: documentModalType,
            sourceStatusId: documentModalSourceStatusId,
            taskId,
          });
        }}
        onIssuanceComplete={
          documentModalSourceStatusId
            ? () => markItemSuccess(documentModalSourceStatusId)
            : documentModalFallbackItemKey
              ? () => markItemSuccessByKey(documentModalFallbackItemKey)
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
          setNestName(updated.name);
          setNestRegistryStatus(updated.latest_registry_status ?? null);
          setNestLedgerStatus(updated.latest_ledger_status ?? null);
          setNestRegistryHasFile(updated.has_registry_file ?? false);
          setNestLedgerHasFile(updated.has_ledger_file ?? false);
          setNestRegistryFileUrl(updated.latest_registry_file_url ?? null);
          setNestLedgerFileUrl(updated.latest_ledger_file_url ?? null);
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
