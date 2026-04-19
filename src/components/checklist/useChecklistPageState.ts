import { useEffect, useRef, useState } from 'react';
import type {
  ActionNotice,
  ChecklistItem,
  ChecklistTab,
  ChecklistTabId,
} from './types';
import useServerChecklist from './useServerChecklist';

type UseChecklistPageStateParams = {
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
  nestId,
}: UseChecklistPageStateParams) {
  const [activeTab, setActiveTab] = useState<ChecklistTabId>('before');
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const groupsInitialized = useRef(false);
  const [actionNotice, setActionNotice] = useState<ActionNotice | null>(null);

  const serverChecklist = useServerChecklist(nestId ?? null);
  const checklist = serverChecklist.checklist;
  const serverProgress = serverChecklist.serverProgress;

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

  const stageMap: Record<ChecklistTabId, 'PRE' | 'CONTRACT' | 'POST'> = {
    before: 'PRE',
    during: 'CONTRACT',
    after: 'POST',
  };

  const currentTab = checklist.find((tab) => tab.id === activeTab);
  const clientCounts = getCheckableCounts(currentTab);
  const stageProgress = serverProgress?.by_stage.find(
    (s) => s.stage === stageMap[activeTab],
  );

  const currentTabItems = stageProgress?.total ?? clientCounts.totalItems;
  const currentTabCompleted = stageProgress?.checked ?? clientCounts.completedItems;
  const currentTabProgress =
    stageProgress?.progress_percent ??
    (clientCounts.totalItems > 0
      ? (clientCounts.completedItems / clientCounts.totalItems) * 100
      : 0);
  const isAllCompleted = currentTabCompleted === currentTabItems && currentTabItems > 0;

  const toggleItem = (itemId: string) => {
    void serverChecklist.toggleItem(itemId);
  };

  const toggleSubItem = (itemId: string, subItemId: string) => {
    void serverChecklist.toggleSubItem(itemId, subItemId);
  };

  const markItemSuccess = (statusId: string) => {
    void serverChecklist.markItemSuccess(statusId);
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
    actionNotice,
    setActionNotice,
    toggleItem,
    toggleSubItem,
    markItemSuccess,
    isGroupCompleted,
    toggleExpand,
  };
}
