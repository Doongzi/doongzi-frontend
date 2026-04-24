const LEGACY_DRAFT_NESTS_STORAGE_KEY = 'doongzi.nests.draft';
const SELECTED_NEST_ID_STORAGE_KEY = 'doongzi.selectedNestId';

const isBrowser = () => typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

const isLegacyLocalNestId = (nestId: string) => nestId.startsWith('local-nest-');

const clearLegacyDraftNests = () => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.removeItem(LEGACY_DRAFT_NESTS_STORAGE_KEY);
};

export const readStoredSelectedNestId = (): string | null => {
  if (!isBrowser()) {
    return null;
  }

  clearLegacyDraftNests();

  const selectedNestId = window.localStorage.getItem(SELECTED_NEST_ID_STORAGE_KEY);
  if (!selectedNestId || selectedNestId.trim().length === 0) {
    return null;
  }

  if (isLegacyLocalNestId(selectedNestId)) {
    window.localStorage.removeItem(SELECTED_NEST_ID_STORAGE_KEY);
    return null;
  }

  return selectedNestId;
};

export const writeStoredSelectedNestId = (nestId: string | null) => {
  if (!isBrowser()) {
    return;
  }

  clearLegacyDraftNests();

  if (!nestId || isLegacyLocalNestId(nestId)) {
    window.localStorage.removeItem(SELECTED_NEST_ID_STORAGE_KEY);
    return;
  }

  window.localStorage.setItem(SELECTED_NEST_ID_STORAGE_KEY, nestId);
};

export const clearStoredNestState = () => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.removeItem(LEGACY_DRAFT_NESTS_STORAGE_KEY);
  window.localStorage.removeItem(SELECTED_NEST_ID_STORAGE_KEY);
};
