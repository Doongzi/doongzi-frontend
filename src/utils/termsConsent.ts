import type { SocialLoginConsent } from '../types/auth';

const STORAGE_KEY = 'doongzi:terms_consent';

export const writeTermsConsent = (consent: SocialLoginConsent): void => {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
};

export const readTermsConsent = (): SocialLoginConsent | null => {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SocialLoginConsent;
  } catch {
    return null;
  }
};

export const clearTermsConsent = (): void => {
  sessionStorage.removeItem(STORAGE_KEY);
};
