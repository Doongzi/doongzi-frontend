import { getItemIcon } from '../components/checklist/checklistContent';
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

export default function ChecklistPage() {
  const { selectedNestId } = useNest();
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
    nestId: selectedNestId,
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
                getItemIcon={getItemIcon}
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
          nestId={selectedNestId}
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
