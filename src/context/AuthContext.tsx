import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { setAccessTokenResolver, setTokenRefreshHandler } from '../api/index';
import { authAPI, createAuthSession } from '../api/auth';
import type { AuthSession } from '../types/auth';
import {
  clearStoredAuthSession,
  hasStoredAuthSessionExpired,
  readStoredAuthSession,
  writeStoredAuthSession,
} from '../utils/tokenStorage';

interface AuthContextType {
  isBootstrapped: boolean;
  isLoggedIn: boolean;
  session: AuthSession | null;
  accessToken: string | null;
  refreshToken: string | null;
  login: (session?: AuthSession) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const readInitialSession = () => {
  const storedSession = readStoredAuthSession();

  if (!storedSession) {
    return null;
  }

  if (hasStoredAuthSessionExpired(storedSession)) {
    clearStoredAuthSession();
    return null;
  }

  return storedSession;
};

const createCompatibilitySession = (): AuthSession => ({
  accessToken: '',
  refreshToken: '',
  tokenType: 'Bearer',
  expiresIn: 0,
  issuedAt: Date.now(),
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(readInitialSession);
  const [isBootstrapped] = useState(true);
  const sessionRef = useRef(session);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    setTokenRefreshHandler(async () => {
      const currentSession = sessionRef.current;

      if (!currentSession?.refreshToken) {
        return null;
      }

      try {
        const data = await authAPI.refreshToken({ refresh_token: currentSession.refreshToken });
        const newSession = createAuthSession(data);
        writeStoredAuthSession(newSession);
        setSession(newSession);
        return newSession.accessToken;
      } catch {
        clearStoredAuthSession();
        setSession(null);
        return null;
      }
    });

    return () => setTokenRefreshHandler(null);
  }, []);

  useEffect(() => {
    setAccessTokenResolver(() => {
      if (!session?.accessToken) {
        return null;
      }

      return session.accessToken;
    });

    return () => {
      setAccessTokenResolver(null);
    };
  }, [session]);

  const login = (nextSession?: AuthSession) => {
    if (!nextSession) {
      // Temporary compatibility path until LoginPage is wired to backend auth.
      setSession(createCompatibilitySession());
      return;
    }

    writeStoredAuthSession(nextSession);
    setSession(nextSession);
  };

  const logout = () => {
    clearStoredAuthSession();
    setSession(null);
  };

  return (
    <AuthContext.Provider
      value={{
        isBootstrapped,
        isLoggedIn: session !== null,
        session,
        accessToken: session?.accessToken || null,
        refreshToken: session?.refreshToken || null,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
