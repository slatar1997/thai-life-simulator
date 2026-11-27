import { expect, type BrowserContext, type Locator, type Page } from '@playwright/test';
import {
  HASH_ROUTES,
  ROUTE_SCREEN_TEST_IDS,
  TEST_IDS,
  VIEWPORTS,
  type HashRoute,
  type PrimaryTabId,
  type ViewportPreset,
} from './contracts';

export interface GotoRouteOptions {
  waitForScreen?: boolean;
  timeoutMs?: number;
}

export interface RuntimeGuardOptions {
  forbidLocalhostRequests?: boolean;
  allowExpectedConsoleWarnings?: boolean;
}

export interface RuntimeGuardHandle {
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
  readonly failedAssetUrls: string[];
  readonly forbiddenLocalhostUrls: string[];
  assertClean(): void;
  reset(): void;
}

function ensureTrailingSlash(url: string): string {
  return url.endsWith('/') ? url : `${url}/`;
}

function getConfiguredBaseUrl(): string {
  const explicitBaseUrl = process.env.E2E_BASE_URL ?? process.env.PLAYWRIGHT_BASE_URL;
  if (explicitBaseUrl) {
    return ensureTrailingSlash(explicitBaseUrl);
  }
  const port = process.env.E2E_PORT ?? process.env.PLAYWRIGHT_PORT ?? '4173';
  const serverMode = process.env.E2E_SERVER_MODE ?? 'dev';
  const rawBasePath =
    process.env.VITE_BASE_PATH ?? (serverMode === 'preview' ? '/thai-life-simulator/' : '/');
  const normalizedPath = rawBasePath.startsWith('/') ? rawBasePath : `/${rawBasePath}`;
  const pathWithSlash = normalizedPath.endsWith('/') ? normalizedPath : `${normalizedPath}/`;
  return `http://127.0.0.1:${port}${pathWithSlash}`;
}

export function resolveHashUrl(baseURL: string | undefined, route: HashRoute): string {
  const effectiveBase = ensureTrailingSlash(baseURL ?? getConfiguredBaseUrl());
  const baseWithoutHash = effectiveBase.split('#')[0] ?? effectiveBase;
  return new URL(route, ensureTrailingSlash(baseWithoutHash)).toString();
}

export async function gotoRoute(
  page: Page,
  route: HashRoute,
  options?: GotoRouteOptions
): Promise<Locator> {
  const waitForScreen = options?.waitForScreen ?? true;
  const timeout = options?.timeoutMs ?? 20_000;

  const currentUrl = page.url();
  const targetUrl = currentUrl.startsWith('http')
    ? resolveHashUrl(currentUrl.split('#')[0], route)
    : route;

  await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout });

  const screenTestId = ROUTE_SCREEN_TEST_IDS[route];
  const screenLocator = page.getByTestId(screenTestId);

  if (waitForScreen) {
    await expect(screenLocator).toBeVisible({ timeout });
  }

  return screenLocator;
}

export async function reloadPreservingSubpath(
  page: Page,
  expectedRoute?: HashRoute
): Promise<Locator> {
  await page.reload({ waitUntil: 'domcontentloaded' });

  const routeToCheck: HashRoute =
    expectedRoute ??
    ((await page.evaluate(() => window.location.hash || '#/')) as HashRoute);

  const normalizedRoute = (
    Object.values(HASH_ROUTES).includes(routeToCheck) ? routeToCheck : HASH_ROUTES.HOME
  ) as HashRoute;

  const screenLocator = page.getByTestId(ROUTE_SCREEN_TEST_IDS[normalizedRoute]);
  await expect(screenLocator).toBeVisible();
  return screenLocator;
}

const TAB_TEST_ID_MAP: Record<PrimaryTabId, string> = {
  life: TEST_IDS.TAB_LIFE,
  'career-edu': TEST_IDS.TAB_CAREER_EDU,
  relationships: TEST_IDS.TAB_RELATIONSHIPS,
  'finance-assets': TEST_IDS.TAB_FINANCE_ASSETS,
  activities: TEST_IDS.TAB_ACTIVITIES,
};

export async function switchPrimaryTab(page: Page, tab: PrimaryTabId): Promise<Locator> {
  const tabBtn = page.getByTestId(TAB_TEST_ID_MAP[tab]);
  await expect(tabBtn).toBeVisible();
  await tabBtn.click();
  return tabBtn;
}

export function findSemanticControl(
  root: Page | Locator,
  labelPattern: RegExp | string,
  roles: Array<'button' | 'tab' | 'link' | 'menuitem' | 'combobox' | 'checkbox' | 'switch'> = [
    'button',
    'tab',
    'link',
    'menuitem',
    'combobox',
    'checkbox',
    'switch',
  ]
): Locator {
  const matcher =
    typeof labelPattern === 'string'
      ? new RegExp(labelPattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
      : labelPattern;

  const locators = roles.map((role) => root.getByRole(role, { name: matcher }));
  let combined = locators[0];
  for (let i = 1; i < locators.length; i++) {
    combined = combined.or(locators[i]);
  }
  return combined.first();
}

export async function openSubPanel(
  page: Page,
  tab: PrimaryTabId,
  subPanelPattern: RegExp | string
): Promise<Locator> {
  await switchPrimaryTab(page, tab);
  const control = findSemanticControl(page, subPanelPattern, [
    'tab',
    'button',
    'link',
    'menuitem',
  ]);
  await expect(control).toBeVisible();
  await control.click();
  return control;
}

export async function setViewportPreset(page: Page, preset: ViewportPreset): Promise<void> {
  const size = preset === 'mobile' ? VIEWPORTS.MOBILE : VIEWPORTS.DESKTOP;
  await page.setViewportSize(size);
}

export async function setOfflineMode(context: BrowserContext, offline: boolean): Promise<void> {
  await context.setOffline(offline);
}

export async function clearBrowserPersistence(page: Page): Promise<void> {
  const url = page.url();
  if (!url || !url.startsWith('http')) {
    await page.goto(HASH_ROUTES.HOME, {
      waitUntil: 'domcontentloaded',
    });
  }

  await page.evaluate(async () => {
    try {
      window.localStorage.clear();
      window.sessionStorage.clear();
    } catch {
      // Ignore storage access errors in restricted contexts
    }

    if (typeof indexedDB !== 'undefined' && typeof indexedDB.databases === 'function') {
      const dbs = await indexedDB.databases();
      await Promise.all(
        dbs
          .map((db) => db.name)
          .filter((name): name is string => Boolean(name))
          .map(
            (name) =>
              new Promise<void>((resolve) => {
                const req = indexedDB.deleteDatabase(name);
                req.onsuccess = () => resolve();
                req.onerror = () => resolve();
                req.onblocked = () => resolve();
              })
          )
      );
    }
  });
}

export function attachRuntimeGuard(
  page: Page,
  options?: RuntimeGuardOptions
): RuntimeGuardHandle {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedAssetUrls: string[] = [];
  const forbiddenLocalhostUrls: string[] = [];

  const forbidLocalhost = options?.forbidLocalhostRequests ?? false;
  const allowWarnings = options?.allowExpectedConsoleWarnings ?? true;

  page.on('console', (msg) => {
    const type = msg.type();
    if (type === 'error') {
      consoleErrors.push(msg.text());
    } else if (type === 'warning' && !allowWarnings) {
      consoleErrors.push(`[warning] ${msg.text()}`);
    }
  });

  page.on('pageerror', (err) => {
    pageErrors.push(err.message || String(err));
  });

  page.on('response', (res) => {
    const url = res.url();
    const status = res.status();
    if (status >= 400 && !url.includes('favicon.ico')) {
      failedAssetUrls.push(`${status} ${url}`);
    }
  });

  page.on('request', (req) => {
    const url = req.url();
    if (
      forbidLocalhost &&
      (url.startsWith('http://localhost') || url.startsWith('https://localhost'))
    ) {
      forbiddenLocalhostUrls.push(url);
    }
  });

  return {
    get consoleErrors() {
      return consoleErrors;
    },
    get pageErrors() {
      return pageErrors;
    },
    get failedAssetUrls() {
      return failedAssetUrls;
    },
    get forbiddenLocalhostUrls() {
      return forbiddenLocalhostUrls;
    },
    assertClean() {
      expect(pageErrors, `Unexpected page errors: ${pageErrors.join(' | ')}`).toEqual([]);
      expect(consoleErrors, `Unexpected console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
      expect(failedAssetUrls, `Failed asset responses: ${failedAssetUrls.join(' | ')}`).toEqual([]);
      if (forbidLocalhost) {
        expect(
          forbiddenLocalhostUrls,
          `Forbidden localhost requests: ${forbiddenLocalhostUrls.join(' | ')}`
        ).toEqual([]);
      }
    },
    reset() {
      consoleErrors.length = 0;
      pageErrors.length = 0;
      failedAssetUrls.length = 0;
      forbiddenLocalhostUrls.length = 0;
    },
  };
}
