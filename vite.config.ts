import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Described in .env.example. An empty value means the default one.
  const env = loadEnv(mode, process.cwd(), ['BACKEND_', 'WEB_']);
  const backendUrl = env['BACKEND_URL'] || 'http://localhost:3000';
  return {
    plugins: [react(), tailwindcss()],
    server: {
      // The links in the backend's emails lead to this port, so do not fall back to another one.
      port: Number(env['WEB_PORT'] || 5173),
      strictPort: true,
      host: env['WEB_HOST'] || 'localhost',
      // The app calls its own origin, as behind the production proxy. Preview uses this too.
      proxy: { '/api': backendUrl, '/socket.io': { target: backendUrl, ws: true } },
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            // The libraries change rarely: after an update of the app, players keep them cached.
            groups: [
              {
                name: 'react',
                test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
                priority: 1,
              },
              { name: 'libraries', test: /node_modules/ },
            ],
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.spec.{ts,tsx}'],
      setupFiles: ['src/test/setup.ts'],
      // Over the waits of a test: see asyncUtilTimeout in the setup.
      testTimeout: 20_000,
    },
  };
});
