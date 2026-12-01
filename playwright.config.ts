import { defineConfig } from '@playwright/test';

// Uses an installed browser channel instead of downloading one:
// "chrome" on CI runners, override with PW_CHANNEL=msedge on Windows.
const channel = process.env.PW_CHANNEL ?? 'chrome';
const port = 4780;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}/flowboard/`,
    channel,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npm run build && npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}/flowboard/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
