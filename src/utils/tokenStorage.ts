import type { AuthSession } from '../types/auth';

const AUTH_SESSION_STORAGE_KEY = 'doongzi.auth.session';

const isBrowser = () => typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

export const getAuthStorageKey = () => AUTH_SESSION_STORAGE_KEY;

export const hasStoredAuthSessionExpired = (
  session: AuthSession,
  now = Date.now()
) => session.expiresIn > 0 && session.issuedAt + session.expiresIn * 1000 <= now;

export const readStoredAuthSession = (): AuthSession | null => {
  if (!isBrowser()) {
    return null;
  }

  const rawValue = window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY);

  if (!rawValue) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawValue) as Partial<AuthSession>;

    if (
      typeof parsed.accessToken !== 'string' ||
      typeof parsed.refreshToken !== 'string' ||
      typeof parsed.tokenType !== 'string' ||
      typeof parsed.expiresIn !== 'number' ||
      typeof parsed.issuedAt !== 'number'
    ) {
      window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
      return null;
    }

    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
      tokenType: parsed.tokenType,
      expiresIn: parsed.expiresIn,
      issuedAt: parsed.issuedAt,
    };
  } catch {
    window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    return null;
  }
};

export const writeStoredAuthSession = (session: AuthSession) => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
};

export const clearStoredAuthSession = () => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
};
