const normalizeBaseUrl = (value: string) => value.replace(/\/+$/, '');

const parseTimeout = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const apiBaseUrl = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL || '/api/v1');

export const env = {
  apiBaseUrl,
  apiTimeout: parseTimeout(import.meta.env.VITE_API_TIMEOUT, 180000),
  debug: import.meta.env.VITE_DEBUG === 'true',
  kakaoJsAppKey: import.meta.env.VITE_KAKAO_JS_APP_KEY as string | undefined,
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined,
  naverClientId: import.meta.env.VITE_NAVER_CLIENT_ID as string | undefined,
};

export const validateEnv = () => {
  const issues: string[] = [];

  if (!env.apiBaseUrl) {
    issues.push('VITE_API_BASE_URL');
  }

  if (!Number.isFinite(env.apiTimeout) || env.apiTimeout <= 0) {
    issues.push('VITE_API_TIMEOUT');
  }

  if (issues.length > 0) {
    console.warn('Invalid environment configuration:', issues.join(', '));
    return false;
  }

  if (import.meta.env.DEV && env.debug) {
    console.info('Frontend config:', {
      apiBaseUrl: env.apiBaseUrl,
      apiTimeout: env.apiTimeout,
    });
  }

  return true;
};
