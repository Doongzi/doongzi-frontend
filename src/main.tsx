import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { env, validateEnv } from './config/env';
import '../index.css';

if (import.meta.env.DEV) {
  validateEnv();

  if (env.debug) {
    console.info('App boot config:', {
      apiBaseUrl: env.apiBaseUrl,
      apiTimeout: env.apiTimeout,
    });
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Failed to find the root element');

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
