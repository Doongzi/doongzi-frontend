import type { LocalNestDraft } from '../types/nestDraft';

const DRAFT_NESTS_STORAGE_KEY = 'doongzi.nests.draft';
const SELECTED_NEST_ID_STORAGE_KEY = 'doongzi.selectedNestId';

const isBrowser = () => typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

export const readStoredDraftNests = (): LocalNestDraft[] => {
  if (!isBrowser()) {
    return [];
  }

  const rawValue = window.localStorage.getItem(DRAFT_NESTS_STORAGE_KEY);

  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);

    if (!Array.isArray(parsed)) {
      window.localStorage.removeItem(DRAFT_NESTS_STORAGE_KEY);
      return [];
    }

    return parsed.filter((item): item is LocalNestDraft => {
      return (
        item !== null &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.addressRoad === 'string' &&
        typeof item.createdAt === 'string' &&
        typeof item.updatedAt === 'string'
      );
    });
  } catch {
    window.localStorage.removeItem(DRAFT_NESTS_STORAGE_KEY);
    return [];
  }
};

export const writeStoredDraftNests = (draftNests: LocalNestDraft[]) => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(DRAFT_NESTS_STORAGE_KEY, JSON.stringify(draftNests));
};

export const readStoredSelectedNestId = (): string | null => {
  if (!isBrowser()) {
    return null;
  }

  const selectedNestId = window.localStorage.getItem(SELECTED_NEST_ID_STORAGE_KEY);
  return selectedNestId && selectedNestId.trim().length > 0 ? selectedNestId : null;
};

export const writeStoredSelectedNestId = (nestId: string | null) => {
  if (!isBrowser()) {
    return;
  }

  if (!nestId) {
    window.localStorage.removeItem(SELECTED_NEST_ID_STORAGE_KEY);
    return;
  }

  window.localStorage.setItem(SELECTED_NEST_ID_STORAGE_KEY, nestId);
};

export const clearStoredNestState = () => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.removeItem(DRAFT_NESTS_STORAGE_KEY);
  window.localStorage.removeItem(SELECTED_NEST_ID_STORAGE_KEY);
};
