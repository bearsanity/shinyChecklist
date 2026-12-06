import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// In dev the API runs separately (npm run dev -w server, or the `api` compose service);
// Vite proxies /api so the session cookie stays same-origin, exactly like production.
const target = process.env.API_PROXY_TARGET ?? 'http://localhost:3000';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': { target, changeOrigin: false },
      '/healthz': { target },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
