import { defineConfig } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const baseURL = (process.env.E2E_BASE_URL || 'http://localhost:3099').trim();

// Decision 7 safety guard: refuse non-local URLs unless E2E_ALLOW_REMOTE=1
const parsedUrl = new URL(baseURL);
const isLocalHost =
  parsedUrl.hostname === 'localhost' ||
  parsedUrl.hostname === '127.0.0.1' ||
  parsedUrl.hostname === '[::1]';

if (!isLocalHost && process.env.E2E_ALLOW_REMOTE !== '1') {
  throw new Error(
    `Refusing to run E2E against non-local URL "${baseURL}". Set E2E_ALLOW_REMOTE=1 to override.`
  );
}

const localChrome = path.join(
  process.env.LOCALAPPDATA || '',
  'ms-playwright',
  'chromium-1255',
  'chrome-win64',
  'chrome.exe'
);

export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    viewport: { width: 1440, height: 900 },
    launchOptions: fs.existsSync(localChrome) ? { executablePath: localChrome } : undefined,
  },
});
