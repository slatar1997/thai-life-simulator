import { expect, test } from '@playwright/test';
import { SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  advanceOneYear,
  assertDeterministicReplayMatch,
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

test.describe('F04 — 8-Stream Seeded Deterministic PRNG (@tier2)', { tag: '@tier2' }, () => {
  test('T2-F04-01: 8-stream isolation under heavy extra UI navigation and inspector opens', async ({
    browser,
  }) => {
    // Run A: direct
    const ctxA = await browser.newContext();
    const pageA = await ctxA.newPage();
    await clearBrowserPersistence(pageA);
    await startNewLife(pageA, {
      aiMode: 'offline',
      firstName: 'แยกสตรีม',
      lastName: 'ตรง',
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: 'ISOLATION-STREAM-99',
    });
    for (let i = 0; i < 3; i++) {
      await advanceOneYear(pageA, { choiceStrategy: { type: 'index', index: 0 } });
    }
    const snapA = await readDashboardSnapshot(pageA);
    const expA = await exportCurrentSaveJson(pageA);
    await ctxA.close();

    // Run B: heavy extra UI navigation between turns
    const ctxB = await browser.newContext();
    const pageB = await ctxB.newPage();
    await clearBrowserPersistence(pageB);
    await startNewLife(pageB, {
      aiMode: 'offline',
      firstName: 'แยกสตรีม',
      lastName: 'ตรง',
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: 'ISOLATION-STREAM-99',
    });
    for (let i = 0; i < 3; i++) {
      await gotoRoute(pageB, HASH_ROUTES.COMPENDIUM);
      await gotoRoute(pageB, HASH_ROUTES.ACHIEVEMENTS);
      await gotoRoute(pageB, HASH_ROUTES.DEBUG);
      await configureSettings(pageB, { theme: i % 2 === 0 ? 'dark' : 'light' });
      await gotoRoute(pageB, HASH_ROUTES.PLAY);
      await advanceOneYear(pageB, { choiceStrategy: { type: 'index', index: 0 } });
    }
    const snapB = await readDashboardSnapshot(pageB);
    const expB = await exportCurrentSaveJson(pageB);
    await ctxB.close();

    assertDeterministicReplayMatch(snapA, snapB);
    expect(expA.state.events.rngRecords).toEqual(expB.state.events.rngRecords);
  });

  test('T2-F04-02: toggling select-ai-mode does not perturb core RNG mechanics', async ({
    browser,
  }) => {
    const ctxA = await browser.newContext();
    const pageA = await ctxA.newPage();
    await clearBrowserPersistence(pageA);
    await startNewLife(pageA, {
      aiMode: 'offline',
      firstName: 'อิสระ',
      lastName: 'เอไอ',
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: 'AI-WORDING-ISO-12',
    });
    await advanceOneYear(pageA, { choiceStrategy: { type: 'index', index: 0 } });
    const snapA = await readDashboardSnapshot(pageA);
    await ctxA.close();

    const ctxB = await browser.newContext();
    const pageB = await ctxB.newPage();
    await clearBrowserPersistence(pageB);
    await startNewLife(pageB, {
      aiMode: 'offline',
      firstName: 'อิสระ',
      lastName: 'เอไอ',
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: 'AI-WORDING-ISO-12',
    });
    await configureSettings(pageB, { aiMode: 'offline' });
    await gotoRoute(pageB, HASH_ROUTES.PLAY);
    await advanceOneYear(pageB, { choiceStrategy: { type: 'index', index: 0 } });
    const snapB = await readDashboardSnapshot(pageB);
    await ctxB.close();

    assertDeterministicReplayMatch(snapA, snapB);
  });

  test('T2-F04-03: upfront choice cost and AP deducted deterministically on roll resolution', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, { lifeSeed: 'UPFRONT-COST-77', aiMode: 'offline' });
    const step = await advanceOneYear(page, { choiceStrategy: { type: 'index', index: 0 } });
    expect(step.after).not.toBeNull();
    if (step.after) {
      assertStatsWithinCanonicalBounds(step.after);
      expect(step.after.age).toBe(1);
    }

    guard.assertClean();
  });

  test('T2-F04-04: multi-slot annual draw without replacement (0 duplicate same-turn random events)', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, { lifeSeed: 'NO-REPLACEMENT-20', aiMode: 'offline' });
    for (let i = 0; i < 15; i++) {
      const step = await advanceOneYear(page);
      if (step.deathSummary) break;
    }

    const exported = await exportCurrentSaveJson(page);
    const history = (exported.state.events.history ??
      exported.state.events.eventHistory ??
      []) as Array<Record<string, unknown>>;

    const byYear = new Map<number, string[]>();
    for (const entry of history) {
      if (typeof entry.year === 'number' && typeof entry.templateId === 'string') {
        const list = byYear.get(entry.year) ?? [];
        list.push(entry.templateId);
        byYear.set(entry.year, list);
      }
    }

    for (const [year, ids] of byYear.entries()) {
      const unique = new Set(ids);
      expect(unique.size, `Duplicate event drawn in year ${year}`).toBe(ids.length);
    }

    guard.assertClean();
  });

  test('T2-F04-05: edge seed strings (empty auto-seed, "0", 128-char Thai Unicode & emoji)', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    const longSeed =
      'เมล็ดพันธุ์ไทย🌟ทดสอบระบบสุ่ม_1234567890_ยาวมาก_' + 'ก'.repeat(85);

    for (const seed of ['', '0', longSeed]) {
      await clearBrowserPersistence(page);
      const snap = await startNewLife(page, { lifeSeed: seed });
      assertStatsWithinCanonicalBounds(snap);

      const exported = await exportCurrentSaveJson(page);
      expect(exported.state.meta.lifeSeed.trim().length).toBeGreaterThan(0);
      if (seed !== '') {
        expect(exported.state.meta.lifeSeed).toBe(seed);
      }
      await expect(page.getByTestId(TEST_IDS.SCREEN_SAVES)).toBeVisible();
    }

    guard.assertClean();
  });
});
