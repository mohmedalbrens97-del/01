import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  // Where the dev server forwards /api requests — i.e. the local backend. This
  // is intentionally separate from VITE_API_URL (the base the *browser* uses):
  // the browser talks to this dev server's own origin via relative /api paths,
  // and the proxy below relays them to the backend. That single-origin setup is
  // what lets one tunnel (e.g. ngrok) expose the client and the API together.
  const proxyTarget = env.VITE_DEV_API_PROXY || 'http://localhost:3000';

  const port = Number(env.VITE_DEV_PORT) || 5173;

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port,
      // Allow tunneling the dev server through ngrok (Host header check).
      allowedHosts: ['.ngrok-free.dev', '.ngrok-free.app', '.ngrok.io', '.ngrok.app'],
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
