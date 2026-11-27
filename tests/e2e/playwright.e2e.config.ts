import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices, type Project } from '@playwright/test';

process.env.PLAYWRIGHT_BROWSERS_PATH ??= '/opt/ms-playwright';

const E2E_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(E2E_DIR, '../..');

function normalizeBasePath(rawPath: string): string {
  const withLeading = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

function ensureTrailingSlash(url: string): string {
  return url.endsWith('/') ? url : `${url}/`;
}

const SERVER_MODE = (process.env.E2E_SERVER_MODE ?? 'dev') as 'dev' | 'preview';
const PORT = Number(process.env.E2E_PORT ?? '4173');
const BASE_PATH = normalizeBasePath(
  process.env.VITE_BASE_PATH ?? (SERVER_MODE === 'preview' ? '/thai-life-simulator/' : '/')
);
const BASE_URL = ensureTrailingSlash(
  process.env.E2E_BASE_URL ?? `http://127.0.0.1:${PORT}${BASE_PATH}`
);

const SKIP_WEBSERVER =
  process.env.E2E_SKIP_WEBSERVER === '1' || BASE_URL.startsWith('https://');

const launchExecutablePath =
  process.env.E2E_EXECUTABLE_PATH ??
  (!fs.existsSync('/opt/ms-playwright') && fs.existsSync('/usr/bin/google-chrome')
    ? '/usr/bin/google-chrome'
    : undefined);

const desktopProject: Project = {
  name: 'desktop-chromium',
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 1440, height: 900 },
    locale: 'th-TH',
    timezoneId: 'Asia/Bangkok',
    launchOptions: launchExecutablePath ? { executablePath: launchExecutablePath } : undefined,
  },
};

const mobileProject: Project = {
  name: 'mobile-chromium',
  use: {
    ...devices['Pixel 7'],
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: 'th-TH',
    timezoneId: 'Asia/Bangkok',
    launchOptions: launchExecutablePath ? { executablePath: launchExecutablePath } : undefined,
  },
};

function resolveProjects(): Project[] {
  if (process.env.E2E_PROJECTS === 'both') {
    return [desktopProject, mobileProject];
  }
  if (process.env.E2E_VIEWPORT === 'mobile') {
    return [mobileProject];
  }
  return [desktopProject];
}

export default defineConfig({
  testDir: E2E_DIR,
  testMatch: ['tier1/**/*.spec.ts', 'tier2/**/*.spec.ts', 'tier3/**/*.spec.ts', 'tier4/**/*.spec.ts'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  outputDir: path.join(PROJECT_ROOT, 'test-results', 'e2e'),
  reporter: [
    ['list'],
    ['html', { outputFolder: path.join(PROJECT_ROOT, 'playwright-report'), open: 'never' }],
  ],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
  },
  projects: resolveProjects(),
  webServer: SKIP_WEBSERVER
    ? undefined
    : {
        command:
          SERVER_MODE === 'preview'
            ? `VITE_BASE_PATH=${BASE_PATH} npm run build && npx vite preview --base ${BASE_PATH} --host 127.0.0.1 --port ${PORT} --strictPort`
            : `npm run dev -- --host 127.0.0.1 --port ${PORT} --strictPort`,
        cwd: PROJECT_ROOT,
        url: BASE_URL,
        reuseExistingServer: !process.env.CI,
        timeout: SERVER_MODE === 'preview' ? 120_000 : 60_000,
      },
});
