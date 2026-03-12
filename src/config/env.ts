export const env = {
  scanWebhookUrl: import.meta.env.VITE_N8N_SCAN_WEBHOOK_URL || '/api/scan',
  checklistWebhookUrl: import.meta.env.VITE_N8N_CHECKLIST_WEBHOOK_URL || '/api/checklist',
};

export const validateEnv = () => {
  const missingVars: string[] = [];

  if (!env.scanWebhookUrl) missingVars.push('VITE_N8N_SCAN_WEBHOOK_URL');
  if (!env.checklistWebhookUrl) missingVars.push('VITE_N8N_CHECKLIST_WEBHOOK_URL');

  if (missingVars.length > 0) {
    console.warn('Missing environment variables:', missingVars.join(', '));
    console.warn('Copy .env.example to .env and add the required webhook URLs.');
    console.warn('Some features may not work properly.');
  }

  return missingVars.length === 0;
};
