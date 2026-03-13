import { useState } from 'react';
import { checklistAPI } from '../../api/checklist';
import type {
  ActionNotice,
  ChecklistItem,
  ChecklistTab,
  ChecklistTabId,
} from './types';

type UseChecklistPageStateParams = {
  initialChecklist: ChecklistTab[];
};

type CheckableCounts = {
  totalItems: number;
  completedItems: number;
};

const getCheckableCounts = (tab?: ChecklistTab): CheckableCounts => {
  let totalItems = 0;
  let completedItems = 0;

  tab?.items.forEach((item) => {
    if (item.isGroup && item.subItems) {
      totalItems += item.subItems.length;
      completedItems += item.subItems.filter((subItem) => subItem.completed).length;
      return;
    }

    if (!item.isGroup) {
      totalItems += 1;
      completedItems += item.completed ? 1 : 0;
    }
  });

  return { totalItems, completedItems };
};

export default function useChecklistPageState({
  initialChecklist,
}: UseChecklistPageStateParams) {
  const [activeTab, setActiveTab] = useState<ChecklistTabId>('before');
  const [checklist, setChecklist] = useState<ChecklistTab[]>(initialChecklist);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [actionNotice, setActionNotice] = useState<ActionNotice | null>(null);

  const currentTab = checklist.find((tab) => tab.id === activeTab);
  const { totalItems: currentTabItems, completedItems: currentTabCompleted } =
    getCheckableCounts(currentTab);
  const currentTabProgress =
    currentTabItems > 0 ? (currentTabCompleted / currentTabItems) * 100 : 0;
  const isAllCompleted = currentTabCompleted === currentTabItems && currentTabItems > 0;

  const toggleItem = (itemId: string) => {
    setChecklist((prev) =>
      prev.map((tab) => ({
        ...tab,
        items: tab.items.map((item) =>
          item.id === itemId ? { ...item, completed: !item.completed } : item,
        ),
      })),
    );
  };

  const toggleSubItem = (itemId: string, subItemId: string) => {
    setChecklist((prev) =>
      prev.map((tab) => ({
        ...tab,
        items: tab.items.map((item) => {
          if (item.id !== itemId || !item.subItems) {
            return item;
          }

          return {
            ...item,
            subItems: item.subItems.map((subItem) =>
              subItem.id === subItemId
                ? { ...subItem, completed: !subItem.completed }
                : subItem,
            ),
          };
        }),
      })),
    );
  };

  const isGroupCompleted = (item: ChecklistItem) => {
    if (!item.subItems) {
      return false;
    }

    return item.subItems.every((subItem) => subItem.completed);
  };

  const toggleExpand = (itemId: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);

      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }

      return next;
    });
  };

  const handleExportPDF = async () => {
    setActionNotice(null);
    setIsExportingPDF(true);

    try {
      const result = await checklistAPI.exportPDF(checklist);

      if (result.success && result.downloadUrl) {
        window.open(result.downloadUrl, '_blank');
        setActionNotice({
          kind: 'success',
          message: '\uCCB4\uD06C\uB9AC\uC2A4\uD2B8 PDF \uB9C1\uD06C\uB97C \uC5F4\uC5C8\uC2B5\uB2C8\uB2E4.',
        });
      } else {
        setActionNotice({
          kind: 'error',
          message: 'PDF \uC0DD\uC131\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4.',
        });
      }
    } catch (error) {
      console.error('PDF \uC0DD\uC131 \uC2E4\uD328:', error);
      setActionNotice({
        kind: 'error',
        message: 'PDF \uC0DD\uC131 \uC911 \uC624\uB958\uAC00 \uBC1C\uC0DD\uD588\uC2B5\uB2C8\uB2E4.',
      });
    } finally {
      setIsExportingPDF(false);
    }
  };

  const handleSendEmail = async () => {
    setActionNotice(null);
    setIsSendingEmail(true);

    try {
      const result = await checklistAPI.sendEmail('user@example.com', checklist);

      if (result.success) {
        setActionNotice({
          kind: 'success',
          message:
            result.message ||
            '\uC774\uBA54\uC77C \uC804\uC1A1 \uC694\uCCAD\uC744 \uC644\uB8CC\uD588\uC2B5\uB2C8\uB2E4.',
        });
      } else {
        setActionNotice({
          kind: 'error',
          message:
            result.message ||
            '\uC774\uBA54\uC77C \uC804\uC1A1\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4.',
        });
      }
    } catch (error) {
      console.error('\uC774\uBA54\uC77C \uC804\uC1A1 \uC2E4\uD328:', error);
      setActionNotice({
        kind: 'error',
        message:
          '\uC774\uBA54\uC77C \uC804\uC1A1 \uC911 \uC624\uB958\uAC00 \uBC1C\uC0DD\uD588\uC2B5\uB2C8\uB2E4.',
      });
    } finally {
      setIsSendingEmail(false);
    }
  };

  return {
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
  };
}
