import { useState } from 'react';
import {
  ACTION_LABELS,
  COLORS,
  DOCUMENT_MODAL_TYPES,
  type DocumentModalType,
  getItemIcon,
  initialChecklist,
} from '../components/checklist/checklistContent';
import ChecklistItemSection from '../components/checklist/ChecklistItemSection';
import ChecklistSummaryPanel from '../components/checklist/ChecklistSummaryPanel';
import useChecklistPageState from '../components/checklist/useChecklistPageState';
import type {
  ChecklistActionButton,
} from '../components/checklist/types';
import Navigation from '../components/common/Navigation';
import RiskAnalysisModal from '../components/common/RiskAnalysisModal';
import DocumentAnalysisModal from '../components/common/DocumentAnalysisModal';
import InsuranceCheckModal from '../components/common/InsuranceCheckModal';

export default function ChecklistPage() {
  const [isRiskModalOpen, setIsRiskModalOpen] = useState(false);
  const [isDocumentModalOpen, setIsDocumentModalOpen] = useState(false);
  const [documentModalType, setDocumentModalType] = useState<DocumentModalType | null>(null);
  const [isInsuranceModalOpen, setIsInsuranceModalOpen] = useState(false);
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
    actionNotice,
    setActionNotice,
    toggleItem,
    toggleSubItem,
    isGroupCompleted,
    toggleExpand,
    handleExportPDF,
    handleSendEmail,
  } = useChecklistPageState({
    initialChecklist,
  });

  const handleCheckInsurance = () => {
    setActionNotice(null);
    setIsInsuranceModalOpen(true);
  };

  const handleAnalyzeRisk = () => {
    setActionNotice(null);
    setIsRiskModalOpen(true);
  };

  const handleOpenDocumentModal = (docType: DocumentModalType) => {
    setActionNotice(null);
    setDocumentModalType(docType);
    setIsDocumentModalOpen(true);
  };

  const handlePendingAction = (label: string) => {
    setActionNotice({
      kind: 'info',
      message: `${label} ${ACTION_LABELS.pendingSuffix}`,
    });
  };

  const handleActionButtonClick = (button: ChecklistActionButton) => {
    if (button.url) {
      window.open(button.url, '_blank');
      return;
    }

    if (button.label === ACTION_LABELS.insurance) {
      handleCheckInsurance();
      return;
    }

    if (button.label === ACTION_LABELS.risk) {
      handleAnalyzeRisk();
      return;
    }

    if (button.label === ACTION_LABELS.registry) {
      handleOpenDocumentModal(DOCUMENT_MODAL_TYPES.registry);
      return;
    }

    if (button.label === ACTION_LABELS.contract) {
      handleOpenDocumentModal(DOCUMENT_MODAL_TYPES.contract);
      return;
    }

    if (button.label === ACTION_LABELS.building) {
      handleOpenDocumentModal(DOCUMENT_MODAL_TYPES.building);
      return;
    }

    handlePendingAction(button.label);
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: COLORS.bgMain, paddingBottom: '80px' }}>
      <Navigation />

      <div style={{ textAlign: 'center', padding: '20px 20px 60px', backgroundColor: COLORS.bgMain }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          // gap: '12px',
          marginBottom: '12px'
        }}>
          <img
            src="/scan.png"
            alt="둥지스캔"
            style={{
              width: '80px',
              height: '80px',
              objectFit: 'contain'
            }}
          />
          <h1 style={{ fontSize: '32px', fontWeight: '700', color: COLORS.textMain, marginBottom: '12px' }}>
            둥지 계약 체크리스트
          </h1>
        </div>
        <p style={{ fontSize: '16px', color: COLORS.textSub }}>
          전세사기 없는 집 구하기, 함께 해요!
        </p>
      </div>

      <div style={{ maxWidth: '1000px', margin: '-30px auto 60px', padding: '0 20px', position: 'relative', zIndex: 10 }}>
        <div style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          boxShadow: '0 8px 32px rgba(166, 130, 99, 0.1)',
          overflow: 'hidden'
        }}>
          <ChecklistSummaryPanel
            activeTab={activeTab}
            tabs={checklist.map((tab) => ({ id: tab.id, name: tab.name }))}
            currentTabCompleted={currentTabCompleted}
            currentTabItems={currentTabItems}
            currentTabProgress={currentTabProgress}
            isAllCompleted={isAllCompleted}
            isExportingPDF={isExportingPDF}
            isSendingEmail={isSendingEmail}
            actionNotice={actionNotice}
            onExportPDF={handleExportPDF}
            onSendEmail={handleSendEmail}
            onTabChange={setActiveTab}
            colors={{
              bgSub: COLORS.bgSub,
              border: COLORS.border,
              primary: COLORS.primary,
              textMain: COLORS.textMain,
              textSub: COLORS.textSub,
              whyBg: COLORS.whyBg,
            }}
          />

          <div style={{
            padding: '20px 28px 28px'
          }}>
            {currentTab?.items.map((item) => (
              <ChecklistItemSection
                key={item.id}
                item={item}
                isExpanded={expandedItems.has(item.id)}
                expandedItems={expandedItems}
                groupCompleted={isGroupCompleted(item)}
                getItemIcon={getItemIcon}
                onToggleExpand={toggleExpand}
                onToggleItem={toggleItem}
                onToggleSubItem={toggleSubItem}
                onActionButtonClick={handleActionButtonClick}
                colors={{
                  bgCard: COLORS.bgCard,
                  bgSub: COLORS.bgSub,
                  primary: COLORS.primary,
                  accent: COLORS.accent,
                  textMain: COLORS.textMain,
                  textSub: COLORS.textSub,
                  border: COLORS.border,
                  iconBg: COLORS.iconBg,
                  infoBg: COLORS.infoBg,
                  infoIcon: COLORS.infoIcon,
                  whyBg: COLORS.whyBg,
                  whyIcon: COLORS.whyIcon,
                  noteBg: COLORS.noteBg,
                  noteBorder: COLORS.noteBorder,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <RiskAnalysisModal
        isOpen={isRiskModalOpen}
        onClose={() => setIsRiskModalOpen(false)}
      />

      {documentModalType && (
        <DocumentAnalysisModal
          isOpen={isDocumentModalOpen}
          onClose={() => {
            setIsDocumentModalOpen(false);
            setDocumentModalType(null);
          }}
          docType={documentModalType}
        />
      )}

      <InsuranceCheckModal
        isOpen={isInsuranceModalOpen}
        onClose={() => setIsInsuranceModalOpen(false)}
      />

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
