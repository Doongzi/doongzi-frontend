import type {
  ChecklistPersistenceMode,
  ChecklistTab,
} from './types';

const CHECKLIST_PROGRESS_STORAGE_KEY = 'doongzi.checklist.progress.v1';

type ChecklistProgressMap = Record<string, boolean>;

export const CHECKLIST_PERSISTENCE_MODE: ChecklistPersistenceMode = 'local-fallback';

export const CHECKLIST_LOCAL_FALLBACK_NOTICE =
  '\uCCB4\uD06C \uC0C1\uD0DC\uB294 \uD604\uC7AC \uBE0C\uB77C\uC6B0\uC800\uC5D0\uB9CC \uC784\uC2DC \uC800\uC7A5\uB429\uB2C8\uB2E4. \uC11C\uBC84 \uC800\uC7A5\uC740 \uC544\uC9C1 \uC5F0\uACB0\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.';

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
