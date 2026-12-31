import { defineConfig } from '@playwright/test';
import { loadEnv } from 'vite';

const PORT = Number(loadEnv('test', process.cwd(), 'E2E_')['E2E_PORT'] || 4173);

export default defineConfig({
  testDir: 'e2e',
  // It needs the backend: see playwright.game.config.ts.
  testIgnore: 'game/**',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  // The installed Google Chrome, so that no browser has to be downloaded.
  use: { baseURL: `http://localhost:${PORT}`, channel: 'chrome' },
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    port: PORT,
  },
});
