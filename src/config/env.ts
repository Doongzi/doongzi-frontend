const normalizeBaseUrl = (value: string) => value.replace(/\/+$/, '');

const parseTimeout = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const apiBaseUrl = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL || '/api/v1');
const legacyScanWebhookUrl =
  import.meta.env.VITE_LEGACY_SCAN_WEBHOOK_URL ||
  import.meta.env.VITE_N8N_SCAN_WEBHOOK_URL ||
  '/api/scan';
const legacyChecklistWebhookUrl =
  import.meta.env.VITE_LEGACY_CHECKLIST_WEBHOOK_URL ||
  import.meta.env.VITE_N8N_CHECKLIST_WEBHOOK_URL ||
  '/api/checklist';
const devNestId = import.meta.env.VITE_DEV_NEST_ID?.trim() || '';

export const env = {
  apiBaseUrl,
  apiTimeout: parseTimeout(import.meta.env.VITE_API_TIMEOUT, 180000),
  debug: import.meta.env.VITE_DEBUG === 'true',
  legacyScanWebhookUrl,
  legacyChecklistWebhookUrl,
  devNestId,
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
      legacyScanWebhookUrl: env.legacyScanWebhookUrl,
      legacyChecklistWebhookUrl: env.legacyChecklistWebhookUrl,
      devNestId: env.devNestId || '(not set)',
    });
  }

  return true;
};
