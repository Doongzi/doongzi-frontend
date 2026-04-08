import { CHECKLIST_MASTER } from '../../constants/checklist';
import type {
  ChecklistActionId,
  ChecklistItem,
  ChecklistPersistenceMode,
  ChecklistSubItem,
  ChecklistTab,
  ChecklistTabId,
} from './types';

export const STAGE_INFO: Record<string, { id: ChecklistTabId; name: string }> = {
  PRE: { id: 'before', name: '계약 전' },
  CONTRACT: { id: 'during', name: '계약 중' },
  POST: { id: 'after', name: '계약 후' },
};

export const buildChecklistFromMaster = (): ChecklistTab[] => {
  const groupItems: Record<string, ChecklistItem> = {};
  const topLevelItems: Record<ChecklistTabId, ChecklistItem[]> = {
    before: [],
    during: [],
    after: [],
  };

  // 1pass: 그룹 항목 먼저 등록
  Object.entries(CHECKLIST_MASTER).forEach(([key, master]) => {
    if (!master.isGroup) {
      return;
    }
    const { id: tabId } = STAGE_INFO[master.stage] ?? STAGE_INFO.PRE;
    const item: ChecklistItem = {
      id: key,
      title: master.title,
      completed: false,
      whatIsIt: master.whatIsIt || undefined,
      whyDoIt: master.whyDoIt || undefined,
      buttons: master.buttons?.map((b) => ({
        label: b.label,
        url: b.url,
        type: b.type,
        actionId: b.actionId as ChecklistActionId | undefined,
      })),
      isGroup: true,
      subItems: [],
      lockedMessage: master.lockedMessage ?? undefined,
    };
    groupItems[key] = item;
    topLevelItems[tabId].push(item);
  });

  // 2pass: 자식·독립 항목 처리
  Object.entries(CHECKLIST_MASTER).forEach(([key, master]) => {
    if (master.isGroup) {
      return;
    }
    const { id: tabId } = STAGE_INFO[master.stage] ?? STAGE_INFO.PRE;

    if (master.parentKey) {
      const subItem: ChecklistSubItem = {
        id: key,
        title: master.title,
        whatIsIt: master.whatIsIt || undefined,
        whyDoIt: master.whyDoIt || undefined,
        additionalNote: master.additionalNote,
        completed: false,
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
        id: key,
        title: master.title,
        completed: false,
        whatIsIt: master.whatIsIt || undefined,
        whyDoIt: master.whyDoIt || undefined,
        additionalNote: master.additionalNote,
        buttons: master.buttons?.map((b) => ({
          label: b.label,
          url: b.url,
          type: b.type,
          actionId: b.actionId as ChecklistActionId | undefined,
        })),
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

const CHECKLIST_PROGRESS_STORAGE_KEY = 'doongzi.checklist.progress.v1';

type ChecklistProgressMap = Record<string, boolean>;

export const CHECKLIST_PERSISTENCE_MODE: ChecklistPersistenceMode = 'local-fallback';

export const CHECKLIST_LOCAL_FALLBACK_NOTICE =
  '체크 상태는 현재 브라우저에만 임시 저장됩니다. 서버 저장은 아직 연결되지 않았습니다.';

const canUseStorage = () =>
  typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

const readStoredProgress = (): ChecklistProgressMap => {
  if (!canUseStorage()) {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(CHECKLIST_PROGRESS_STORAGE_KEY);

    if (!raw) {
      return {};
    }

    const parsed = JSON.parse(raw);

    return typeof parsed === 'object' && parsed !== null ? (parsed as ChecklistProgressMap) : {};
  } catch (error) {
    console.error('Failed to read checklist progress from local storage:', error);
    return {};
  }
};

const extractProgressMap = (checklist: ChecklistTab[]): ChecklistProgressMap => {
  const next: ChecklistProgressMap = {};

  checklist.forEach((tab) => {
    tab.items.forEach((item) => {
      next[item.id] = item.completed;

      item.subItems?.forEach((subItem) => {
        next[subItem.id] = subItem.completed;
      });
    });
  });

  return next;
};

const writeStoredProgress = (checklist: ChecklistTab[]) => {
  if (!canUseStorage()) {
    return;
  }

  try {
    window.localStorage.setItem(
      CHECKLIST_PROGRESS_STORAGE_KEY,
      JSON.stringify(extractProgressMap(checklist)),
    );
  } catch (error) {
    console.error('Failed to write checklist progress to local storage:', error);
  }
};

const applyStoredProgress = (
  checklist: ChecklistTab[],
  progressMap: ChecklistProgressMap,
): ChecklistTab[] =>
  checklist.map((tab) => ({
    ...tab,
    items: tab.items.map((item) => ({
      ...item,
      completed:
        typeof progressMap[item.id] === 'boolean' ? progressMap[item.id] : item.completed,
      subItems: item.subItems?.map((subItem) => ({
        ...subItem,
        completed:
          typeof progressMap[subItem.id] === 'boolean'
            ? progressMap[subItem.id]
            : subItem.completed,
      })),
    })),
  }));

export const hydrateChecklistWithFallback = (initialChecklist: ChecklistTab[]) =>
  applyStoredProgress(initialChecklist, readStoredProgress());

export const toggleChecklistItemWithFallback = (
  checklist: ChecklistTab[],
  itemId: string,
) => {
  const nextChecklist = checklist.map((tab) => ({
    ...tab,
    items: tab.items.map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item,
    ),
  }));

  writeStoredProgress(nextChecklist);
  return nextChecklist;
};

export const toggleChecklistSubItemWithFallback = (
  checklist: ChecklistTab[],
  itemId: string,
  subItemId: string,
) => {
  const nextChecklist = checklist.map((tab) => ({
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
  }));

  writeStoredProgress(nextChecklist);
  return nextChecklist;
};
