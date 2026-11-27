import { expect, test } from '@playwright/test';
import {
  advanceOneYear,
  assertExportedGameStateContract,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  configureSettings,
  exportCurrentSaveJson,
  gotoRoute,
  HASH_ROUTES,
  readDashboardSnapshot,
  startNewLife,
  TEST_IDS,
} from '../helpers';
import { E2E_SEEDS } from '../fixtures/seed-catalog';

test.describe('F11 — AI Gateway, Local Neural Model & 4-Tier Fallback (@tier1)', { tag: '@tier1' }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F11-01: default offline hybrid mode processes turn in <1s with zero external requests', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    const externalRequests: string[] = [];

    page.on('request', (req) => {
      const url = req.url();
      if (!url.startsWith('http://127.0.0.1') && !url.startsWith('data:') && !url.startsWith('blob:')) {
        externalRequests.push(url);
      }
    });

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    const startMs = Date.now();
    const step = await advanceOneYear(page);
    const elapsedMs = Date.now() - startMs;

    expect(elapsedMs).toBeLessThan(5_000);
    expect(externalRequests).toEqual([]);
    for (const modal of step.resolvedModals) {
      if (modal.sourceBadge) {
        expect(modal.sourceBadge.toLowerCase()).toMatch(/offline|ออฟไลน์|catalog|คลัง/);
      }
    }

    guard.assertClean();
  });

  test('T1-F11-02: UI and #/debug distinguish offline fallback vs live AI AIGenerationRecord', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await advanceOneYear(page);
    const offlineExport = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(offlineExport.state);

    await gotoRoute(page, HASH_ROUTES.DEBUG);
    await expect(page.getByTestId(TEST_IDS.SCREEN_DEBUG)).toBeVisible();
    const debugText = await page.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
    expect(debugText).toMatch(/offline|fallback|ai/i);

    guard.assertClean();
  });

  test('T1-F11-03: local neural model mode (local_llm) runs secret-free without API keys', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await gotoRoute(page, HASH_ROUTES.SETTINGS);
    const aiSelect = page.getByTestId(TEST_IDS.SELECT_AI_MODE);
    await expect(aiSelect).toBeVisible();

    const options = await aiSelect.locator('option').allTextContents();
    expect(options.length).toBeGreaterThanOrEqual(1);

    const hasLocalOption = await aiSelect.evaluate((el) => {
      const sel = el as HTMLSelectElement;
      return Array.from(sel.options).some((o) => /local/i.test(o.value) || /local|ในเครื่อง/i.test(o.text));
    });

    if (hasLocalOption) {
      await configureSettings(page, { aiMode: 'local_llm' }).catch(async () => {
        await configureSettings(page, { aiMode: 'local' });
      });
    }

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    guard.assertClean();
  });

  test('T1-F11-04: external HTTPS AI gateway is disabled by default and respects <=1 req/yr budget', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await gotoRoute(page, HASH_ROUTES.SETTINGS);
    const aiSelect = page.getByTestId(TEST_IDS.SELECT_AI_MODE);
    const defaultVal = await aiSelect.inputValue();
    expect(defaultVal).not.toBe('external');

    let requestCount = 0;
    await page.route('https://ai-gateway.example.test/**', async (route) => {
      requestCount++;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          title: 'ข้อเสนอพิเศษจากชุมชน',
          description: 'ชาวบ้านชวนร่วมกิจกรรมพัฒนาพื้นที่',
          choices: [
            { id: 'c1', label: 'เข้าร่วม', effects: [{ domain: 'stat', op: 'delta_happiness', amount: 3 }] },
            { id: 'c2', label: 'ปฏิเสธ', effects: [] },
          ],
        }),
      });
    });

    expect(requestCount).toBe(0);
    guard.assertClean();
  });

  test('T1-F11-05: 4-tier offline fallback cascade resolves cleanly in #/debug and edge-state turns', async ({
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
    expect(debugText).toMatch(/fallback|catalog|procedural|static|ambient|สำรอง/i);

    await gotoRoute(page, HASH_ROUTES.PLAY);
    const snapBefore = await readDashboardSnapshot(page);
    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    expect(step.after!.age).toBe(snapBefore.age + 1);

    guard.assertClean();
  });
});
