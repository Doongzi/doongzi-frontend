import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import type { LocalNestDraft, SelectedNestSummary } from '../types/nestDraft';
import {
  clearStoredNestState,
  readStoredDraftNests,
  readStoredSelectedNestId,
  writeStoredDraftNests,
  writeStoredSelectedNestId,
} from '../utils/nestStorage';
import type { PostcodeSelectedAddress } from '../types/nestAddress';
import type { ValidatedNestAddressSnapshot } from '../types/nestDraft';

interface CreateLocalNestDraftInput {
  name: string;
  addressRoad: string;
  addressDetail?: string | null;
  fullAddress?: string | null;
  zonecode?: string | null;
  jibunAddress?: string | null;
  buildingName?: string | null;
  detailValidated?: boolean;
  postcodeSelection?: PostcodeSelectedAddress | null;
  validatedAddress?: ValidatedNestAddressSnapshot | null;
  deposit?: number | null;
  rent?: number | null;
  memo?: string | null;
}

interface NestContextType {
  draftNests: LocalNestDraft[];
  selectedNestId: string | null;
  selectedNestSummary: SelectedNestSummary | null;
  addDraftNest: (input: CreateLocalNestDraftInput) => LocalNestDraft;
  replaceDraftNests: (nextDraftNests: LocalNestDraft[]) => void;
  selectNest: (nestId: string | null) => void;
  clearNestState: () => void;
}

const NestContext = createContext<NestContextType | undefined>(undefined);

const createDraftNest = (input: CreateLocalNestDraftInput): LocalNestDraft => {
  const timestamp = new Date().toISOString();

  return {
    id: `local-nest-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: input.name.trim(),
    addressRoad: input.addressRoad.trim(),
    addressDetail: input.addressDetail?.trim() || null,
    fullAddress: input.fullAddress?.trim() || null,
    zonecode: input.zonecode?.trim() || null,
    jibunAddress: input.jibunAddress?.trim() || null,
    buildingName: input.buildingName?.trim() || null,
    detailValidated: input.detailValidated ?? false,
    postcodeSelection: input.postcodeSelection ?? null,
    validatedAddress: input.validatedAddress ?? null,
    deposit: input.deposit ?? null,
    rent: input.rent ?? null,
    memo: input.memo?.trim() || null,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
};

export function NestProvider({ children }: { children: ReactNode }) {
  const { isBootstrapped, isLoggedIn } = useAuth();
  const [draftNests, setDraftNests] = useState<LocalNestDraft[]>([]);
  const [selectedNestId, setSelectedNestId] = useState<string | null>(null);

  useEffect(() => {
    if (!isBootstrapped) {
      return;
    }

    if (!isLoggedIn) {
      setDraftNests([]);
      setSelectedNestId(null);
      clearStoredNestState();
      return;
    }

    const storedDraftNests = readStoredDraftNests();
    const storedSelectedNestId = readStoredSelectedNestId();
    const hasSelectedNest = storedDraftNests.some((nest) => nest.id === storedSelectedNestId);

    setDraftNests(storedDraftNests);
    setSelectedNestId(hasSelectedNest ? storedSelectedNestId : storedDraftNests[0]?.id ?? null);
  }, [isBootstrapped, isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn) {
      return;
    }

    writeStoredDraftNests(draftNests);
  }, [draftNests, isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn) {
      return;
    }

    writeStoredSelectedNestId(selectedNestId);
  }, [selectedNestId, isLoggedIn]);

  const selectedNestSummary = useMemo<SelectedNestSummary | null>(() => {
    const selectedNest = draftNests.find((nest) => nest.id === selectedNestId);

    if (!selectedNest) {
      return null;
    }

    return {
      id: selectedNest.id,
      name: selectedNest.name,
      addressRoad: selectedNest.addressRoad,
      addressDetail: selectedNest.addressDetail,
      fullAddress: selectedNest.fullAddress ?? null,
      zonecode: selectedNest.zonecode ?? null,
    };
  }, [draftNests, selectedNestId]);

  const addDraftNest = (input: CreateLocalNestDraftInput) => {
    const createdNest = createDraftNest(input);

    setDraftNests((currentDraftNests) => [...currentDraftNests, createdNest]);
    setSelectedNestId(createdNest.id);

    return createdNest;
  };

  const replaceDraftNests = (nextDraftNests: LocalNestDraft[]) => {
    setDraftNests(nextDraftNests);
    setSelectedNestId((currentSelectedNestId) => {
      if (currentSelectedNestId && nextDraftNests.some((nest) => nest.id === currentSelectedNestId)) {
        return currentSelectedNestId;
      }

      return nextDraftNests[0]?.id ?? null;
    });
  };

  const selectNest = (nestId: string | null) => {
    if (!nestId) {
      setSelectedNestId(null);
      return;
    }

    setSelectedNestId(nestId);
  };

  const clearNestState = () => {
    setDraftNests([]);
    setSelectedNestId(null);
    clearStoredNestState();
  };

  return (
    <NestContext.Provider
      value={{
        draftNests,
        selectedNestId,
        selectedNestSummary,
        addDraftNest,
        replaceDraftNests,
        selectNest,
        clearNestState,
      }}
    >
      {children}
    </NestContext.Provider>
  );
}

export function useNest() {
  const context = useContext(NestContext);

  if (context === undefined) {
    throw new Error('useNest must be used within a NestProvider');
  }

  return context;
}
