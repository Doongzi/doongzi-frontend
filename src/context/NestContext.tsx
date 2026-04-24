import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import {
  clearStoredNestState,
  readStoredSelectedNestId,
  writeStoredSelectedNestId,
} from '../utils/nestStorage';

interface NestContextType {
  selectedNestId: string | null;
  selectNest: (nestId: string | null) => void;
  clearNestState: () => void;
}

const NestContext = createContext<NestContextType | undefined>(undefined);

export function NestProvider({ children }: { children: ReactNode }) {
  const { isBootstrapped, isLoggedIn } = useAuth();
  const [selectedNestId, setSelectedNestId] = useState<string | null>(null);

  useEffect(() => {
    if (!isBootstrapped) {
      return;
    }

    if (!isLoggedIn) {
      setSelectedNestId(null);
      clearStoredNestState();
      return;
    }

    const storedSelectedNestId = readStoredSelectedNestId();
    setSelectedNestId(storedSelectedNestId);
  }, [isBootstrapped, isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn) {
      return;
    }

    writeStoredSelectedNestId(selectedNestId);
  }, [selectedNestId, isLoggedIn]);

  const selectNest = (nestId: string | null) => {
    if (!nestId) {
      setSelectedNestId(null);
      return;
    }

    setSelectedNestId(nestId);
  };

  const clearNestState = () => {
    setSelectedNestId(null);
    clearStoredNestState();
  };

  return (
    <NestContext.Provider
      value={{
        selectedNestId,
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
