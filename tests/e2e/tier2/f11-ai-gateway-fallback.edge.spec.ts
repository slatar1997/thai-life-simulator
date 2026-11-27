import { expect, test } from '@playwright/test';
import {
  advanceOneYear,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  configureSettings,
  exportCurrentSaveJson,
  gotoRoute,
  HASH_ROUTES,
  setOfflineMode,
  startNewLife,
  TEST_IDS,
} from '../helpers';
import { E2E_SEEDS } from '../fixtures/seed-catalog';

test.describe('F11 — AI Gateway, Local Model & 4-Tier Fallback (Boundary & Negative, @tier2)', { tag: '@tier2' }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F11-01: context.setOffline(true) allows 10 consecutive turns with zero failed requests', async ({
    page,
    context,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await setOfflineMode(context, true);

    for (let i = 0; i < 10; i++) {
      const step = await advanceOneYear(page);
      expect(step.after).not.toBeNull();
      assertStatsWithinCanonicalBounds(step.after!);
      for (const modal of step.resolvedModals) {
        if (modal.sourceBadge) {
          expect(modal.sourceBadge.toLowerCase()).toMatch(/offline|ออฟไลน์|catalog|คลัง/);
        }
      }
    }

    await setOfflineMode(context, false);
    guard.assertClean();
  });

  test('T2-F11-02: 8s hard timeout falls back cleanly and discards late AI response', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await page.route('https://mock-ai.example.test/**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 9_500));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          title: 'LATE_AI_EVENT',
          description: 'ตอบกลับช้ากว่ากำหนด',
          choices: [
            { id: 'c1', label: 'ตกลง', effects: [] },
            { id: 'c2', label: 'ยกเลิก', effects: [] },
          ],
        }),
      });
    });

    await configureSettings(page, { aiMode: 'external' });
    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    for (const modal of step.resolvedModals) {
      expect(modal.title).not.toBe('LATE_AI_EVENT');
    }

    guard.assertClean();
  });

  test('T2-F11-03: HTTP 503 external AI failure caps retries (<=2 requests/turn) and uses fallback', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    let hitCount = 0;

    await page.route('https://mock-ai.example.test/**', async (route) => {
      hitCount++;
      await route.fulfill({ status: 503, body: 'Service Unavailable' });
    });

    await configureSettings(page, { aiMode: 'external' });
    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    expect(hitCount).toBeLessThanOrEqual(2);

    guard.assertClean();
  });

  test('T2-F11-04: truncated JSON and HTTP 429 fall back gracefully without leaking raw errors in UI', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    let callNum = 0;

    await page.route('https://mock-ai.example.test/**', async (route) => {
      callNum++;
      if (callNum === 1) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: '{"title":"ข้อมูลขาด',
        });
      } else {
        await route.fulfill({ status: 429, body: 'Rate Limit Exceeded' });
      }
    });

    await configureSettings(page, { aiMode: 'external' });
    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    const step1 = await advanceOneYear(page);
    expect(step1.after).not.toBeNull();
    const step2 = await advanceOneYear(page);
    expect(step2.after).not.toBeNull();

    const bodyText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(bodyText).not.toContain('SyntaxError');
    expect(bodyText).not.toContain('Rate Limit Exceeded');

    guard.assertClean();
  });

  test('T2-F11-05: #/debug, storage, and exported save JSON never expose raw API credentials', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await gotoRoute(page, HASH_ROUTES.DEBUG);
    const debugText = await page.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
    expect(debugText).not.toMatch(/sk-[A-Za-z0-9]{20,}|ghp_|AIzaSy/);

    const storageDump = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
    expect(storageDump).not.toMatch(/sk-[A-Za-z0-9]{20,}|ghp_|AIzaSy/);

    const exported = await exportCurrentSaveJson(page);
    expect(exported.rawJson).not.toMatch(/sk-[A-Za-z0-9]{20,}|ghp_|AIzaSy/);

    guard.assertClean();
  });
});
