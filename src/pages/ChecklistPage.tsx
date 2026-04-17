import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { nestsAPI } from '../api/nests';
import ChecklistPageHero from '../components/checklist/ChecklistPageHero';
import ChecklistItemSection from '../components/checklist/ChecklistItemSection';
import ChecklistSummaryPanel from '../components/checklist/ChecklistSummaryPanel';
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
import RiskAnalysisModal from '../components/common/RiskAnalysisModal';
import DocumentAnalysisModal from '../components/common/DocumentAnalysisModal';
import InsuranceCheckModal from '../components/common/InsuranceCheckModal';
import NestDetailModal from '../components/nest/NestDetailModal';
import { useNest } from '../context/NestContext';
import { WARM_THEME_COLORS } from '../styles/theme';
import type { IssuanceStatus } from '../types/profile';

const COLORS = WARM_THEME_COLORS;

export default function ChecklistPage() {
  const { nestId } = useParams<{ nestId: string }>();
  const { selectNest } = useNest();
  const navigate = useNavigate();

  // NestContext 동기화
  useEffect(() => {
    if (nestId) selectNest(nestId);
  }, [nestId, selectNest]);

  // 둥지 이름/주소 fetch
  const [isNestLinkHovered, setIsNestLinkHovered] = useState(false);
  const [isNestDetailModalOpen, setIsNestDetailModalOpen] = useState(false);
  const [nestName, setNestName] = useState('');
  const [nestAddress, setNestAddress] = useState('');
  const [nestRegistryStatus, setNestRegistryStatus] = useState<IssuanceStatus | null>(null);
  const [nestLedgerStatus, setNestLedgerStatus] = useState<IssuanceStatus | null>(null);
  const [nestRegistryHasFile, setNestRegistryHasFile] = useState(false);
  const [nestLedgerHasFile, setNestLedgerHasFile] = useState(false);
  const [nestRegistryFileUrl, setNestRegistryFileUrl] = useState<string | null>(null);
  const [nestLedgerFileUrl, setNestLedgerFileUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!nestId) return;
    let cancelled = false;
    nestsAPI.get(nestId).then((data) => {
      if (cancelled) return;
      setNestName(data.name);
      setNestAddress(data.address_road + (data.address_detail ? ` ${data.address_detail}` : ''));
      setNestRegistryStatus(data.latest_registry_status ?? null);
      setNestLedgerStatus(data.latest_ledger_status ?? null);
      setNestRegistryHasFile(data.has_registry_file ?? false);
      setNestLedgerHasFile(data.has_ledger_file ?? false);
      setNestRegistryFileUrl(data.latest_registry_file_url ?? null);
      setNestLedgerFileUrl(data.latest_ledger_file_url ?? null);
    }).catch(() => {});
    return () => { cancelled = true; };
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
    isGroupCompleted,
    toggleExpand,
  } = useChecklistPageState({
    nestId: nestId ?? null,
  });
  const {
    isRiskModalOpen,
    isDocumentModalOpen,
    documentModalType,
    documentModalMode,
    documentModalSourceStatusId,
    isInsuranceModalOpen,
    handleActionButtonClick,
    openDocumentModal,
    closeRiskModal,
    closeDocumentModal,
    closeInsuranceModal,
  } = useChecklistActionFlow({
    setActionNotice,
  });

  const [documentModalTaskId, setDocumentModalTaskId] = useState<string | null>(null);
  const prevDocumentModalTypeRef = useRef(documentModalType);
  if (prevDocumentModalTypeRef.current !== documentModalType) {
    prevDocumentModalTypeRef.current = documentModalType;
    if (documentModalTaskId !== null) setDocumentModalTaskId(null);
  }

  // 문서 발급 모달이 닫힐 때 둥지 발급 상태 갱신 (모달 재오픈 시 최신 상태 반영)
  useEffect(() => {
    if (isDocumentModalOpen || !nestId) return;
    let cancelled = false;
    nestsAPI.get(nestId).then((data) => {
      if (cancelled) return;
      setNestRegistryStatus(data.latest_registry_status ?? null);
      setNestLedgerStatus(data.latest_ledger_status ?? null);
      setNestRegistryHasFile(data.has_registry_file ?? false);
      setNestLedgerHasFile(data.has_ledger_file ?? false);
      setNestRegistryFileUrl(data.latest_registry_file_url ?? null);
      setNestLedgerFileUrl(data.latest_ledger_file_url ?? null);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [isDocumentModalOpen, nestId]);

  // 모달에서 "발급하러 가기" 링크로 진입 시 해당 발급 모달 자동 오픈
  const [searchParams, setSearchParams] = useSearchParams();
  const autoActionHandled = useRef(false);
  useEffect(() => {
    if (autoActionHandled.current) return;
    const action = searchParams.get('action');
    if (action !== 'registryIssue' && action !== 'buildingIssue') return;

    autoActionHandled.current = true;
    openDocumentModal(action === 'registryIssue' ? '등기부등본' : '건축물대장', 'issuance');

    const next = new URLSearchParams(searchParams);
    next.delete('action');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, openDocumentModal]);

  return (
    <div style={CHECKLIST_PAGE_SHELL_STYLE}>
      <Navigation />

      {/* 둥지 이름 링크 (호버 시 주소 tooltip) */}
      {nestId && nestName && (
        <div
          style={{
            maxWidth: '1120px',
            margin: '0 auto',
            padding: '16px 24px 0',
          }}
        >
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <button
              onClick={() => setIsNestDetailModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                color: COLORS.primary,
                fontSize: '14px',
                fontWeight: 700,
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
              }}
              onMouseEnter={() => setIsNestLinkHovered(true)}
              onMouseLeave={() => setIsNestLinkHovered(false)}
              onFocus={() => setIsNestLinkHovered(true)}
              onBlur={() => setIsNestLinkHovered(false)}
            >
              <span>{nestName}</span>
            </button>
            {isNestLinkHovered && nestAddress && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  marginTop: '4px',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  backgroundColor: COLORS.textMain,
                  color: COLORS.white,
                  fontSize: '12px',
                  whiteSpace: 'nowrap',
                  zIndex: 10,
                  pointerEvents: 'none',
                }}
              >
                {nestAddress}
              </div>
            )}
          </div>
        </div>
      )}

      <ChecklistPageHero />

      <div style={CHECKLIST_CONTENT_WRAPPER_STYLE}>
        <div style={CHECKLIST_CARD_SHELL_STYLE}>
          <ChecklistSummaryPanel
            activeTab={activeTab}
            tabs={checklist.map((tab) => ({ id: tab.id, name: tab.name }))}
            currentTabCompleted={currentTabCompleted}
            currentTabItems={currentTabItems}
            currentTabProgress={currentTabProgress}
            isAllCompleted={isAllCompleted}
            actionNotice={actionNotice}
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

      <RiskAnalysisModal
        isOpen={isRiskModalOpen}
        onClose={closeRiskModal}
      />

      <DocumentAnalysisModal
        isOpen={isDocumentModalOpen}
        onClose={closeDocumentModal}
        docType={documentModalType ?? '등기부등본'}
        nestId={nestId ?? null}
        preferredAction={documentModalMode}
        currentIssuanceStatus={
          documentModalType === '등기부등본' ? nestRegistryStatus :
          documentModalType === '건축물대장' ? nestLedgerStatus :
          null
        }
        hasFile={
          documentModalType === '등기부등본' ? nestRegistryHasFile :
          documentModalType === '건축물대장' ? nestLedgerHasFile :
          false
        }
        existingFileUrl={
          documentModalType === '등기부등본' ? nestRegistryFileUrl :
          documentModalType === '건축물대장' ? nestLedgerFileUrl :
          null
        }
        currentTaskId={documentModalTaskId}
        onIssuanceTaskCreated={(taskId) => setDocumentModalTaskId(taskId)}
        onIssuanceComplete={
          documentModalSourceStatusId
            ? () => markItemSuccess(documentModalSourceStatusId)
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
          setNestAddress(updated.address_road + (updated.address_detail ? ` ${updated.address_detail}` : ''));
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
          openDocumentModal(docType === 'registry' ? '등기부등본' : '건축물대장', 'issuance');
        }}
      />

    </div>
  );
}
