import { defineConfig } from '@playwright/test';

import { API_URL, SITE_PORT, SITE_URL } from './e2e/game/backend.ts';

/** The full game against the real backend: `npm run test:game`. */
export default defineConfig({
  testDir: 'e2e/game',
  globalSetup: './e2e/game/setup.ts',
  forbidOnly: !!process.env['CI'],
  // Four rounds of 30 seconds, and a crash of the server.
  timeout: 6 * 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list', { printSteps: true }]],
  use: { baseURL: SITE_URL, channel: 'chrome', actionTimeout: 15_000 },
  webServer: {
    command: `npm run build && npm run preview -- --port ${SITE_PORT} --strictPort`,
    port: SITE_PORT,
    env: { BACKEND_URL: API_URL },
    // The proxy complains about every request during the crash.
    stderr: 'ignore',
  },
});
