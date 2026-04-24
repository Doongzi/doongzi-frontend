import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.VITE_DEV_API_TARGET || 'http://localhost:8000';
  const legacyProxyTarget = env.VITE_DEV_LEGACY_PROXY_TARGET || '';

  return {
    plugins: [react()],
    resolve: {
      extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'],
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    build: {
      target: 'esnext',
      outDir: 'build',
    },
    server: {
      port: 3000,
      open: true,
      proxy: {
        '/api/v1/notifications/stream': {
          target: apiTarget,
          changeOrigin: true,
          headers: { Connection: 'keep-alive' },
        },
        '/api/v1': {
          target: apiTarget,
          changeOrigin: true,
        },
        ...(legacyProxyTarget
          ? {
              '/api/scan': {
                target: legacyProxyTarget,
                changeOrigin: true,
              },
              '/api/checklist': {
                target: legacyProxyTarget,
                changeOrigin: true,
              },
            }
          : {}),
      },
    },
  };
});
