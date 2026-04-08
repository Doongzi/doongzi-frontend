import { useEffect, useRef, useState } from 'react';
import { checklistAPI } from '../../api/checklist';
import {
  CHECKLIST_LOCAL_FALLBACK_NOTICE,
  hydrateChecklistWithFallback,
  toggleChecklistItemWithFallback,
  toggleChecklistSubItemWithFallback,
} from './checklistAdapter';
import type {
  ActionNotice,
  ChecklistItem,
  ChecklistTab,
  ChecklistTabId,
} from './types';
import useServerChecklist from './useServerChecklist';

type UseChecklistPageStateParams = {
  initialChecklist: ChecklistTab[];
  nestId?: string | null;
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
  nestId,
}: UseChecklistPageStateParams) {
  const [activeTab, setActiveTab] = useState<ChecklistTabId>('before');
  const [localChecklist, setLocalChecklist] = useState<ChecklistTab[]>(() =>
    hydrateChecklistWithFallback(initialChecklist),
  );
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const groupsInitialized = useRef(false);
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [actionNotice, setActionNotice] = useState<ActionNotice | null>(null);

  const serverChecklist = useServerChecklist(nestId ?? null);
  const isServerMode = Boolean(nestId);
  const checklist = isServerMode ? serverChecklist.checklist : localChecklist;

  // 체크리스트 데이터가 처음 로드될 때 그룹 항목을 기본 펼침 상태로 초기화
  useEffect(() => {
    if (groupsInitialized.current) return;
    const hasItems = checklist.some((tab) => tab.items.length > 0);
    if (!hasItems) return;
    groupsInitialized.current = true;
    setExpandedItems((prev) => {
      const next = new Set(prev);
      checklist.forEach((tab) => {
        tab.items.forEach((item) => {
          if (item.isGroup) next.add(item.id);
        });
      });
      return next;
    });
  }, [checklist]);

  const currentTab = checklist.find((tab) => tab.id === activeTab);
  const { totalItems: currentTabItems, completedItems: currentTabCompleted } =
    getCheckableCounts(currentTab);
  const currentTabProgress =
    currentTabItems > 0 ? (currentTabCompleted / currentTabItems) * 100 : 0;
  const isAllCompleted = currentTabCompleted === currentTabItems && currentTabItems > 0;

  const toggleItem = (itemId: string) => {
    if (isServerMode) {
      void serverChecklist.toggleItem(itemId);
    } else {
      setLocalChecklist((prev) => toggleChecklistItemWithFallback(prev, itemId));
    }
  };

  const toggleSubItem = (itemId: string, subItemId: string) => {
    if (isServerMode) {
      void serverChecklist.toggleSubItem(itemId, subItemId);
    } else {
      setLocalChecklist((prev) => toggleChecklistSubItemWithFallback(prev, itemId, subItemId));
    }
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
          message: '체크리스트 PDF 링크를 열었습니다.',
        });
      } else {
        setActionNotice({
          kind: 'error',
          message: 'PDF 생성에 실패했습니다.',
        });
      }
    } catch (error) {
      console.error('PDF 생성 실패:', error);
      setActionNotice({
        kind: 'error',
        message: 'PDF 생성 중 오류가 발생했습니다.',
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
            '이메일 전송 요청을 완료했습니다.',
        });
      } else {
        setActionNotice({
          kind: 'error',
          message:
            result.message ||
            '이메일 전송에 실패했습니다.',
        });
      }
    } catch (error) {
      console.error('이메일 전송 실패:', error);
      setActionNotice({
        kind: 'error',
        message:
          '이메일 전송 중 오류가 발생했습니다.',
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
    checklistPersistenceNotice: isServerMode ? null : CHECKLIST_LOCAL_FALLBACK_NOTICE,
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
