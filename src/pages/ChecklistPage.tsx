import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { nestsAPI } from '../api/nests';
import { buildChecklistFromMaster } from '../components/checklist/checklistAdapter';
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
import { useNest } from '../context/NestContext';
import { nestDetailPath } from '../routes/paths';
import { WARM_THEME_COLORS } from '../styles/theme';

const COLORS = WARM_THEME_COLORS;

export default function ChecklistPage() {
  const { nestId } = useParams<{ nestId: string }>();
  const { selectNest } = useNest();

  // NestContext 동기화
  useEffect(() => {
    if (nestId) selectNest(nestId);
  }, [nestId, selectNest]);

  // 둥지 이름/주소 fetch
  const [isNestLinkHovered, setIsNestLinkHovered] = useState(false);
  const [nestName, setNestName] = useState('');
  const [nestAddress, setNestAddress] = useState('');
  useEffect(() => {
    if (!nestId) return;
    let cancelled = false;
    nestsAPI.get(nestId).then((data) => {
      if (cancelled) return;
      setNestName(data.name);
      setNestAddress(data.address_road);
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
    isExportingPDF,
    isSendingEmail,
    checklistPersistenceNotice,
    actionNotice,
    setActionNotice,
    toggleItem,
    toggleSubItem,
    isGroupCompleted,
    toggleExpand,
    handleExportPDF,
    handleSendEmail,
  } = useChecklistPageState({
    initialChecklist: buildChecklistFromMaster(),
    nestId: nestId ?? null,
  });
  const {
    isRiskModalOpen,
    isDocumentModalOpen,
    documentModalType,
    documentModalMode,
    isInsuranceModalOpen,
    handleActionButtonClick,
    closeRiskModal,
    closeDocumentModal,
    closeInsuranceModal,
  } = useChecklistActionFlow({
    setActionNotice,
  });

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
            <Link
              to={nestDetailPath(nestId)}
              state={{ from: 'checklist' }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                color: COLORS.primary,
                fontSize: '14px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
              onMouseEnter={() => setIsNestLinkHovered(true)}
              onMouseLeave={() => setIsNestLinkHovered(false)}
              onFocus={() => setIsNestLinkHovered(true)}
              onBlur={() => setIsNestLinkHovered(false)}
            >
              <span>{nestName}</span>
            </Link>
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
            isExportingPDF={isExportingPDF}
            isSendingEmail={isSendingEmail}
            persistenceNotice={checklistPersistenceNotice}
            actionNotice={actionNotice}
            onExportPDF={handleExportPDF}
            onSendEmail={handleSendEmail}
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

      {documentModalType && (
        <DocumentAnalysisModal
          isOpen={isDocumentModalOpen}
          onClose={closeDocumentModal}
          docType={documentModalType}
          nestId={nestId ?? null}
          preferredAction={documentModalMode}
        />
      )}

      <InsuranceCheckModal
        isOpen={isInsuranceModalOpen}
        onClose={closeInsuranceModal}
      />

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
