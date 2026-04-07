import { useCallback, useEffect, useRef, useState } from 'react';
import { type ChecklistStatusItem, type ChecklistStatusValue, nestsAPI } from '../../api/nests';
import { CHECKLIST_MASTER } from '../../constants/checklist';
import type { ChecklistItem, ChecklistSubItem, ChecklistTab } from './types';

const STAGE_TO_TAB: Record<string, 'before' | 'during' | 'after'> = {
  PRE: 'before',
  CONTRACT: 'during',
  POST: 'after',
};

const TAB_NAMES: Record<string, string> = {
  before: '계약 전',
  during: '계약 중',
  after: '계약 후',
};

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

    const tabId = STAGE_TO_TAB[master.stage] ?? 'before';
    const isLocked = serverItem.status === 'LOCKED';

    const groupItem: ChecklistItem = {
      id: serverItem.id,
      title: master.title,
      completed: mapStatusToCompleted(serverItem.status),
      whatIsIt: master.whatIsIt,
      whyDoIt: master.whyDoIt,
      buttons: master.buttons?.map((b) => ({
        label: b.label,
        url: b.url,
        type: b.type,
        actionId: b.actionId,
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

    const tabId = STAGE_TO_TAB[master.stage] ?? 'before';
    const isLocked = serverItem.status === 'LOCKED';

    if (master.parentKey) {
      const subItem: ChecklistSubItem = {
        id: serverItem.id,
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
          actionId: b.actionId,
        })),
      };
      const parent = groupItems[master.parentKey];
      if (parent?.subItems) {
        parent.subItems.push(subItem);
      }
    } else {
      const item: ChecklistItem = {
        id: serverItem.id,
        title: master.title,
        completed: mapStatusToCompleted(serverItem.status),
        whatIsIt: master.whatIsIt,
        whyDoIt: master.whyDoIt,
        buttons: master.buttons?.map((b) => ({
          label: b.label,
          url: b.url,
          type: b.type,
          actionId: b.actionId,
        })),
        isLocked,
        lockedMessage: master.lockedMessage ?? undefined,
      };
      topLevelItems[tabId].push(item);
    }
  });

  return (['before', 'during', 'after'] as const).map((tabId) => ({
    id: tabId,
    name: TAB_NAMES[tabId],
    items: topLevelItems[tabId],
  }));
};

type UseServerChecklistResult = {
  checklist: ChecklistTab[];
  isLoading: boolean;
  error: string | null;
  toggleItem: (statusId: string) => Promise<void>;
  toggleSubItem: (itemId: string, subItemId: string) => Promise<void>;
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

  const applyToggle = useCallback((statusId: string, newStatus: ChecklistStatusValue) => {
    setServerItems((prev) =>
      prev.map((item) => (item.id === statusId ? { ...item, status: newStatus } : item)),
    );
  }, []);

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
      applyToggle(statusId, nextStatus);

      try {
        await nestsAPI.toggleChecklistItem(nestId, statusId, nextStatus);
      } catch {
        applyToggle(statusId, current.status);
      }
    },
    [nestId, applyToggle],
  );

  const toggleSubItem = useCallback(
    async (_itemId: string, subItemId: string) => {
      await toggleItem(subItemId);
    },
    [toggleItem],
  );

  return { checklist, isLoading, error, toggleItem, toggleSubItem };
}
