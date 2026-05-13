import { useCallback, useEffect, useRef, useState } from 'react';
import { type ChecklistStatusItem, type ChecklistStatusValue } from '../../types';
import { nestsAPI } from '../../api/nests';
import { CHECKLIST_MASTER } from '../../constants/checklist';
import { STAGE_INFO } from './checklistAdapter';
import type { ChecklistActionId, ChecklistItem, ChecklistSubItem, ChecklistTab } from './types';

const mapStatusToCompleted = (status: ChecklistStatusValue): boolean => status === 'SUCCESS';

const buildChecklistTabs = (serverItems: ChecklistStatusItem[]): ChecklistTab[] => {
  const groupItems: Record<string, ChecklistItem> = {};
  const topLevelItems: Record<string, ChecklistItem[]> = {
    before: [],
    during: [],
    after: [],
  };

  // 1pass: 그룹 항목 먼저 등록
  serverItems.forEach((serverItem) => {
    const master = CHECKLIST_MASTER[serverItem.item_key];
    if (!master?.isGroup) {
      return;
    }

    const { id: tabId } = STAGE_INFO[master.stage] ?? STAGE_INFO.PRE;
    const isLocked = serverItem.status === 'LOCKED';

    const groupItem: ChecklistItem = {
      id: serverItem.id,
      itemKey: serverItem.item_key,
      title: master.title,
      completed: mapStatusToCompleted(serverItem.status),
      whatIsIt: master.whatIsIt,
      whyDoIt: master.whyDoIt,
      buttons: master.buttons?.map((b) => ({
        label: b.label,
        url: b.url,
        type: b.type,
        actionId: b.actionId as ChecklistActionId | undefined,
      })),
      isGroup: true,
      subItems: [],
      isLocked,
      lockedMessage: master.lockedMessage ?? undefined,
    };
    groupItems[serverItem.item_key] = groupItem;
    topLevelItems[tabId].push(groupItem);
  });

  // 2pass: 자식·독립 항목 처리
  serverItems.forEach((serverItem) => {
    const master = CHECKLIST_MASTER[serverItem.item_key];
    if (!master || master.isGroup) {
      return;
    }

    const { id: tabId } = STAGE_INFO[master.stage] ?? STAGE_INFO.PRE;
    const isLocked = serverItem.status === 'LOCKED';

    if (master.parentKey) {
      const subItem: ChecklistSubItem = {
        id: serverItem.id,
        itemKey: serverItem.item_key,
        title: master.title,
        whatIsIt: master.whatIsIt,
        whyDoIt: master.whyDoIt,
        additionalNote: master.additionalNote,
        completed: mapStatusToCompleted(serverItem.status),
        isLocked,
        lockedMessage: master.lockedMessage ?? undefined,
        buttons: master.buttons?.map((b) => ({
          label: b.label,
          url: b.url,
          type: b.type,
          actionId: b.actionId as ChecklistActionId | undefined,
        })),
      };
      const parent = groupItems[master.parentKey];
      if (parent?.subItems) {
        parent.subItems.push(subItem);
      }
    } else {
      const item: ChecklistItem = {
        id: serverItem.id,
        itemKey: serverItem.item_key,
        title: master.title,
        completed: mapStatusToCompleted(serverItem.status),
        whatIsIt: master.whatIsIt,
        whyDoIt: master.whyDoIt,
        buttons: master.buttons?.map((b) => ({
          label: b.label,
          url: b.url,
          type: b.type,
          actionId: b.actionId as ChecklistActionId | undefined,
        })),
        isLocked,
        lockedMessage: master.lockedMessage ?? undefined,
      };
      topLevelItems[tabId].push(item);
    }
  });

  return Object.values(STAGE_INFO).map(({ id, name }) => ({
    id,
    name,
    items: topLevelItems[id],
  }));
};

type UseServerChecklistResult = {
  checklist: ChecklistTab[];
  isLoading: boolean;
  error: string | null;
  toggleItem: (statusId: string) => Promise<void>;
  toggleSubItem: (itemId: string, subItemId: string) => Promise<void>;
  markItemSuccess: (statusId: string) => Promise<void>;
  markItemSuccessByKey: (itemKey: string) => Promise<void>;
  refreshChecklist: () => Promise<void>;
};

export default function useServerChecklist(nestId: string | null): UseServerChecklistResult {
  const [serverItems, setServerItems] = useState<ChecklistStatusItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const serverItemsRef = useRef(serverItems);
  serverItemsRef.current = serverItems;

  useEffect(() => {
    if (!nestId) {
      return;
    }

    setIsLoading(true);
    setError(null);

    nestsAPI
      .getChecklist(nestId)
      .then((items) => {
        setServerItems(items);
      })
      .catch(() => {
        setError('체크리스트를 불러오지 못했습니다.');
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [nestId]);

  const checklist = buildChecklistTabs(serverItems);

  const refreshChecklist = useCallback(async () => {
    if (!nestId) return;

    const items = await nestsAPI.getChecklist(nestId);
    setServerItems(items);
  }, [nestId]);

  const applyUpdates = useCallback(
    (updates: Array<{ status_id: string; status: ChecklistStatusValue }>) => {
      const updateMap = new Map(updates.map((u) => [u.status_id, u.status]));
      setServerItems((prev) =>
        prev.map((item) => {
          const newStatus = updateMap.get(item.id);
          return newStatus !== undefined ? { ...item, status: newStatus } : item;
        }),
      );
    },
    [],
  );

  const getLatestServerItems = useCallback(async () => {
    if (!nestId) return serverItemsRef.current;
    if (serverItemsRef.current.length > 0) return serverItemsRef.current;

    const items = await nestsAPI.getChecklist(nestId);
    setServerItems(items);
    return items;
  }, [nestId]);

  const toggleItem = useCallback(
    async (statusId: string) => {
      if (!nestId) {
        return;
      }

      const current = serverItemsRef.current.find((item) => item.id === statusId);
      if (!current || current.status === 'LOCKED') {
        return;
      }

      const nextStatus: ChecklistStatusValue = current.status === 'SUCCESS' ? 'TODO' : 'SUCCESS';
      // 낙관적 업데이트: 토글 대상 단일 항목만 즉시 반영
      applyUpdates([{ status_id: statusId, status: nextStatus }]);

      try {
        const result = await nestsAPI.toggleChecklistItem(nestId, statusId, nextStatus);
        // 서버 응답(cascade 포함 전체 변경 목록)으로 상태 동기화
        applyUpdates(result.updated);
      } catch {
        // 실패 시 원래 상태로 복원
        applyUpdates([{ status_id: statusId, status: current.status }]);
      }
    },
    [nestId, applyUpdates],
  );

  const toggleSubItem = useCallback(
    async (_itemId: string, subItemId: string) => {
      await toggleItem(subItemId);
    },
    [toggleItem],
  );

  const markItemSuccess = useCallback(
    async (statusId: string) => {
      if (!nestId) return;

      const items = await getLatestServerItems();
      const current = items.find((item) => item.id === statusId);
      if (!current || current.status === 'SUCCESS' || current.status === 'LOCKED') {
        return;
      }

      try {
        const result = await nestsAPI.toggleChecklistItem(nestId, statusId, 'SUCCESS');
        applyUpdates(result.updated);
      } catch {
        // 자동 체크 실패는 사용자 흐름을 막지 않는다
      }
    },
    [nestId, applyUpdates, getLatestServerItems],
  );

  const markItemSuccessByKey = useCallback(
    async (itemKey: string) => {
      if (!nestId) return;

      const items = await getLatestServerItems();
      const current = items.find((item) => item.item_key === itemKey);
      if (!current || current.status === 'SUCCESS' || current.status === 'LOCKED') {
        return;
      }

      try {
        const result = await nestsAPI.toggleChecklistItem(nestId, current.id, 'SUCCESS');
        applyUpdates(result.updated);
      } catch {
        // 자동 체크 실패는 사용자 흐름을 막지 않는다
      }
    },
    [nestId, applyUpdates, getLatestServerItems],
  );

  return {
    checklist,
    isLoading,
    error,
    toggleItem,
    toggleSubItem,
    markItemSuccess,
    markItemSuccessByKey,
    refreshChecklist,
  };
}
