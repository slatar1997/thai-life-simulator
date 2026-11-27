import { spawn } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { expect, test } from '@playwright/test';
import {
  assertNoHorizontalOverflow,
  assertReadableThaiTypographyAndContrast,
  attachRuntimeGuard,
  clearBrowserPersistence,
  getProjectRootPath,
  gotoRoute,
  HASH_ROUTES,
  randomizeCharacter,
  runProjectCliScript,
  setViewportPreset,
  TEST_IDS,
} from '../helpers';

test.describe('F01 — Project Scaffold & Static Subpath Config (@tier1)', { tag: '@tier1' }, () => {
  test('T1-F01-01: clean TypeScript check and default production static build', async () => {
    const typecheck = await runProjectCliScript('typecheck');
    expect(typecheck.exitCode, `typecheck failed:\n${typecheck.stderr}\n${typecheck.stdout}`).toBe(0);

    const build = await runProjectCliScript('build');
    expect(build.exitCode, `build failed:\n${build.stderr}\n${build.stdout}`).toBe(0);

    const distIndexPath = path.join(getProjectRootPath(), 'dist', 'index.html');
    const html = await fs.readFile(distIndexPath, 'utf-8');

    expect(html).toMatch(/<html[^>]*lang=["']th["']/i);
    expect(html).toContain('./assets/');
    expect(html).not.toMatch(/src=["']https?:\/\/localhost/i);
    expect(html).not.toMatch(/href=["']https?:\/\/localhost/i);
  });

  test('T1-F01-02: repository subpath build and preview serving under /thai-life-simulator/', async ({
    browser,
  }) => {
    const build = await runProjectCliScript('build', [], {
      env: { VITE_BASE_PATH: '/thai-life-simulator/' },
    });
    expect(build.exitCode, `subpath build failed:\n${build.stderr}`).toBe(0);

    const port = 4191;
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
      {
        cwd: getProjectRootPath(),
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );

    const targetUrl = `http://127.0.0.1:${port}/thai-life-simulator/#/`;

    try {
      // Wait for preview server to accept connections
      let ready = false;
      for (let attempt = 0; attempt < 30; attempt++) {
        try {
          const res = await fetch(`http://127.0.0.1:${port}/thai-life-simulator/`);
          if (res.ok) {
            ready = true;
            break;
          }
        } catch {
          // Server still starting
        }
        await new Promise((r) => setTimeout(r, 300));
      }
      expect(ready, 'Preview server did not become ready in time').toBe(true);

      const context = await browser.newContext();
      const page = await context.newPage();
      const guard = attachRuntimeGuard(page, { forbidLocalhostRequests: true });
      const assetStatuses: Array<{ url: string; status: number }> = [];

      page.on('response', (res) => {
        if (res.url().includes('/thai-life-simulator/assets/')) {
          assetStatuses.push({ url: res.url(), status: res.status() });
        }
      });

      await page.goto(targetUrl, { waitUntil: 'networkidle' });
      await expect(page.getByTestId(TEST_IDS.SCREEN_HOME)).toBeVisible();

      expect(assetStatuses.length, 'Expected bundled assets under /thai-life-simulator/assets/').toBeGreaterThan(0);
      for (const asset of assetStatuses) {
        expect(asset.status, `Asset ${asset.url} returned ${asset.status}`).toBe(200);
      }

      guard.assertClean();
      await context.close();
    } finally {
      previewProc.kill('SIGTERM');
    }
  });

  test('T1-F01-03: all 8 canonical hash routes render without full document reload', async ({ page }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await gotoRoute(page, HASH_ROUTES.HOME);
    await page.evaluate(() => {
      (window as unknown as { __navBootId?: string }).__navBootId = 'boot-1';
    });

    // Create a character first so #/play has an active game state
    await gotoRoute(page, HASH_ROUTES.NEW_LIFE);
    await randomizeCharacter(page);
    await page.getByTestId(TEST_IDS.BTN_START_LIFE).click();
    await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();

    const routesToVerify = [
      { route: HASH_ROUTES.HOME, screen: TEST_IDS.SCREEN_HOME },
      { route: HASH_ROUTES.NEW_LIFE, screen: TEST_IDS.SCREEN_NEW_LIFE },
      { route: HASH_ROUTES.PLAY, screen: TEST_IDS.SCREEN_PLAY },
      { route: HASH_ROUTES.SAVES, screen: TEST_IDS.SCREEN_SAVES },
      { route: HASH_ROUTES.ACHIEVEMENTS, screen: TEST_IDS.SCREEN_ACHIEVEMENTS },
      { route: HASH_ROUTES.COMPENDIUM, screen: TEST_IDS.SCREEN_COMPENDIUM },
      { route: HASH_ROUTES.SETTINGS, screen: TEST_IDS.SCREEN_SETTINGS },
      { route: HASH_ROUTES.DEBUG, screen: TEST_IDS.SCREEN_DEBUG },
    ];

    for (const item of routesToVerify) {
      await page.evaluate((hash) => {
        window.location.hash = hash;
      }, item.route);
      await expect(page.getByTestId(item.screen)).toBeVisible();
      const bootId = await page.evaluate(
        () => (window as unknown as { __navBootId?: string }).__navBootId
      );
      expect(bootId, `Full page reload occurred when navigating to ${item.route}`).toBe('boot-1');
    }

    guard.assertClean();
  });

  test('T1-F01-04: mobile-first (390x844) and desktop (1440x900) Thai responsive layout', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await setViewportPreset(page, 'mobile');
    await gotoRoute(page, HASH_ROUTES.HOME);
    await page.getByTestId(TEST_IDS.BTN_NEW_LIFE).click();
    await expect(page.getByTestId(TEST_IDS.SCREEN_NEW_LIFE)).toBeVisible();
    await randomizeCharacter(page);
    await page.getByTestId(TEST_IDS.BTN_START_LIFE).click();
    await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();

    await assertNoHorizontalOverflow(page);
    await assertReadableThaiTypographyAndContrast(page);

    const fontFamily = await page
      .getByTestId(TEST_IDS.SCREEN_PLAY)
      .evaluate((el) => window.getComputedStyle(el).fontFamily);
    expect(fontFamily.length).toBeGreaterThan(0);

    const keyControls = [
      TEST_IDS.TAB_LIFE,
      TEST_IDS.TAB_CAREER_EDU,
      TEST_IDS.TAB_RELATIONSHIPS,
      TEST_IDS.TAB_FINANCE_ASSETS,
      TEST_IDS.TAB_ACTIVITIES,
      TEST_IDS.BTN_AGE_UP,
    ];

    for (const testId of keyControls) {
      const box = await page.getByTestId(testId).boundingBox();
      expect(box, `Control ${testId} missing bounding box on mobile`).not.toBeNull();
      if (box) {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(391);
      }
    }

    await setViewportPreset(page, 'desktop');
    await assertNoHorizontalOverflow(page);
    await assertReadableThaiTypographyAndContrast(page);
    for (const testId of keyControls) {
      await expect(page.getByTestId(testId)).toBeVisible();
    }

    guard.assertClean();
  });

  test('T1-F01-05: isolated git repository and .gitignore hygiene', async () => {
    const root = getProjectRootPath();
    const gitignore = await fs.readFile(path.join(root, '.gitignore'), 'utf-8');
    expect(gitignore.length).toBeGreaterThan(0);

    const ignoredTargets = [
      'node_modules',
      'dist',
      '.env',
      '.env.local',
      '.agents',
      'playwright-report',
      'test-results',
      'coverage',
    ];

    const checkResult = await new Promise<{ exitCode: number; stdout: string }>((resolve) => {
      const child = spawn('git', ['check-ignore', ...ignoredTargets], {
        cwd: root,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      let stdout = '';
      child.stdout.on('data', (d: Buffer) => {
        stdout += d.toString('utf-8');
      });
      child.on('close', (code) => resolve({ exitCode: code ?? -1, stdout }));
    });

    expect(checkResult.exitCode, '.gitignore must ignore all 8 sensitive/build paths').toBe(0);
    for (const target of ignoredTargets) {
      expect(checkResult.stdout).toContain(target);
    }
  });
});
