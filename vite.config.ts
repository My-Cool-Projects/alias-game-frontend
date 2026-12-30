import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { BACKEND_URL = 'http://localhost:3000' } = loadEnv(mode, process.cwd(), 'BACKEND_');
  return {
    plugins: [react(), tailwindcss()],
    server: {
      // The links in the backend's emails lead to this port, so do not fall back to another one.
      port: 5173,
      strictPort: true,
      // The app calls its own origin, as behind the production proxy. Preview uses this too.
      proxy: { '/api': BACKEND_URL, '/socket.io': { target: BACKEND_URL, ws: true } },
    },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.spec.{ts,tsx}'],
      setupFiles: ['src/test/setup.ts'],
    },
  };
});
