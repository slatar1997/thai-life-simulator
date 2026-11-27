import { spawn } from 'node:child_process';
import { expect, test } from '@playwright/test';
import {
  attachRuntimeGuard,
  auditRepoAndBundleSecurityHygiene,
  clearBrowserPersistence,
  getProjectRootPath,
  gotoRoute,
  HASH_ROUTES,
  randomizeCharacter,
  runProjectCliScript,
  setOfflineMode,
  TEST_IDS,
} from '../helpers';

async function waitForServer(url: string): Promise<void> {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Wait for preview server
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Preview server at ${url} did not become ready`);
}

test.describe('F01 — Project Scaffold & Static Subpath Config (@tier2)', { tag: '@tier2' }, () => {
  test('T2-F01-01: subpath browser refresh never 404s across deep hash routes', async ({
    browser,
  }) => {
    const build = await runProjectCliScript('build', [], {
      env: { VITE_BASE_PATH: '/thai-life-simulator/' },
    });
    expect(build.exitCode).toBe(0);

    const port = 4192;
    const previewProc = spawn(
      'npx',
      [
        'vite',
        'preview',
        '--base',
        '/thai-life-simulator/',
        '--host',
        '127.0.0.1',
        '--port',
        String(port),
        '--strictPort',
      ],
      { cwd: getProjectRootPath(), stdio: ['ignore', 'pipe', 'pipe'] }
    );

    try {
      await waitForServer(`http://127.0.0.1:${port}/thai-life-simulator/`);

      const context = await browser.newContext();
      const page = await context.newPage();
      const guard = attachRuntimeGuard(page);

      const deepRoutes = [
        { hash: '#/new-life', screen: TEST_IDS.SCREEN_NEW_LIFE },
        { hash: '#/saves', screen: TEST_IDS.SCREEN_SAVES },
        { hash: '#/settings', screen: TEST_IDS.SCREEN_SETTINGS },
        { hash: '#/debug', screen: TEST_IDS.SCREEN_DEBUG },
      ];

      for (const item of deepRoutes) {
        await page.goto(`http://127.0.0.1:${port}/thai-life-simulator/${item.hash}`, {
          waitUntil: 'domcontentloaded',
        });
        await expect(page.getByTestId(item.screen)).toBeVisible();

        const reloadRes = await page.reload({ waitUntil: 'domcontentloaded' });
        expect(reloadRes?.status()).toBe(200);
        await expect(page.getByTestId(item.screen)).toBeVisible();
      }

      guard.assertClean();
      await context.close();
    } finally {
      previewProc.kill('SIGTERM');
    }
  });

  test('T2-F01-02: alternate arbitrary subpath (/thai_life_game/) zero root-relative asset leaks', async ({
    browser,
  }) => {
    const build = await runProjectCliScript('build', [], {
      env: { VITE_BASE_PATH: '/thai_life_game/' },
    });
    expect(build.exitCode).toBe(0);

    const port = 4193;
    const previewProc = spawn(
      'npx',
      [
        'vite',
        'preview',
        '--base',
        '/thai_life_game/',
        '--host',
        '127.0.0.1',
        '--port',
        String(port),
        '--strictPort',
      ],
      { cwd: getProjectRootPath(), stdio: ['ignore', 'pipe', 'pipe'] }
    );

    try {
      await waitForServer(`http://127.0.0.1:${port}/thai_life_game/`);

      const context = await browser.newContext();
      const page = await context.newPage();
      const guard = attachRuntimeGuard(page);
      const leakedRootRequests: string[] = [];

      page.on('request', (req) => {
        const url = new URL(req.url());
        if (
          url.origin === `http://127.0.0.1:${port}` &&
          !url.pathname.startsWith('/thai_life_game/')
        ) {
          leakedRootRequests.push(req.url());
        }
      });

      await page.goto(`http://127.0.0.1:${port}/thai_life_game/#/`, { waitUntil: 'networkidle' });
      await expect(page.getByTestId(TEST_IDS.SCREEN_HOME)).toBeVisible();
      await page.getByTestId(TEST_IDS.BTN_NEW_LIFE).click();
      await expect(page.getByTestId(TEST_IDS.SCREEN_NEW_LIFE)).toBeVisible();

      expect(leakedRootRequests, `Root-relative leaks: ${leakedRootRequests.join(', ')}`).toEqual(
        []
      );
      guard.assertClean();
      await context.close();
    } finally {
      previewProc.kill('SIGTERM');
    }
  });

  test('T2-F01-03: production bundle and git tree zero-secret and zero-localhost audit', async () => {
    const build = await runProjectCliScript('build');
    expect(build.exitCode).toBe(0);

    const hygiene = await auditRepoAndBundleSecurityHygiene();
    expect(hygiene.gitignoreCoversMandatoryExclusions).toBe(true);
    expect(hygiene.secretPatternMatches).toEqual([]);
    expect(hygiene.hardcodedLocalhostMatchesInDist).toEqual([]);
    expect(hygiene.trackedAgentsOrPrivateFiles).toEqual([]);
  });

  test('T2-F01-04: unknown and malformed hash routes fall back gracefully without crashes', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await gotoRoute(page, HASH_ROUTES.HOME);
    await page.evaluate(() => {
      window.location.hash = '#/non-existent-route-999';
    });
    await page.waitForTimeout(100);
    const bodyText1 = (await page.locator('body').innerText()).trim();
    expect(bodyText1.length).toBeGreaterThan(0);

    await page.evaluate(() => {
      window.location.hash = '#/play/../../etc/passwd';
    });
    await page.waitForTimeout(100);
    const bodyText2 = (await page.locator('body').innerText()).trim();
    expect(bodyText2.length).toBeGreaterThan(0);

    guard.assertClean();
  });

  test('T2-F01-05: offline-after-first-load navigation across all primary screens', async ({
    context,
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await gotoRoute(page, HASH_ROUTES.HOME);
    await page.waitForLoadState('networkidle');
    await setOfflineMode(context, true);

    await gotoRoute(page, HASH_ROUTES.NEW_LIFE);
    await randomizeCharacter(page);
    await page.getByTestId(TEST_IDS.BTN_START_LIFE).click();
    await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();

    await gotoRoute(page, HASH_ROUTES.SETTINGS);
    await gotoRoute(page, HASH_ROUTES.COMPENDIUM);
    await gotoRoute(page, HASH_ROUTES.PLAY);

    await setOfflineMode(context, false);
    guard.assertClean();
  });
});
