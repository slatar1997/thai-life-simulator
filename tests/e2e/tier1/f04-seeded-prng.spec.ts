import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  advanceOneYear,
  advanceToAge,
  assertDeterministicReplayMatch,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  gotoRoute,
  HASH_ROUTES,
  loadFromSlot,
  readDashboardSnapshot,
  reloadPreservingSubpath,
  saveToSlot,
  startNewLife,
  TEST_IDS,
} from '../helpers';

const EIGHT_CANONICAL_STREAMS = [
  'character',
  'world',
  'npc',
  'event',
  'outcome',
  'health',
  'finance',
  'rare',
] as const;

test.describe('F04 — 8-Stream Seeded Deterministic PRNG (@tier1)', { tag: '@tier1' }, () => {
  test('T1-F04-01: identical LifeSeed + identical choices produce 100% identical multi-year replay', async ({
    browser,
  }) => {
    const runWithSeed = async () => {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, {
        aiMode: 'offline',
        firstName: 'กานต์',
        lastName: 'คงที่',
        birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
        lifeSeed: E2E_SEEDS.DETERMINISM_REPLAY,
      });

      for (let i = 0; i < 3; i++) {
        await advanceOneYear(page, { choiceStrategy: { type: 'index', index: 0 } });
      }

      const snap = await readDashboardSnapshot(page);
      const exported = await exportCurrentSaveJson(page);
      guard.assertClean();
      await ctx.close();
      return { snap, exported };
    };

    const runA = await runWithSeed();
    const runB = await runWithSeed();

    assertDeterministicReplayMatch(runA.snap, runB.snap);
    expect(runA.exported.state.events.rngRecords).toEqual(runB.exported.state.events.rngRecords);
  });

  test('T1-F04-02: different LifeSeed values yield divergent initial rolls and turn outcomes', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    const birthA = await startNewLife(page, {
      aiMode: 'offline',
      lifeSeed: 'SEED-NORTH-101',
    });
    await advanceOneYear(page);
    await advanceOneYear(page);
    await advanceOneYear(page);
    const afterA = await readDashboardSnapshot(page);

    await clearBrowserPersistence(page);
    const birthB = await startNewLife(page, {
      aiMode: 'offline',
      lifeSeed: 'SEED-SOUTH-909',
    });
    await advanceOneYear(page);
    await advanceOneYear(page);
    await advanceOneYear(page);
    const afterB = await readDashboardSnapshot(page);

    const sameBirth =
      birthA.characterName === birthB.characterName &&
      JSON.stringify(birthA.stats) === JSON.stringify(birthB.stats) &&
      birthA.cashTHB === birthB.cashTHB;
    const sameAfter =
      JSON.stringify(afterA.stats) === JSON.stringify(afterB.stats) &&
      afterA.timelineText === afterB.timelineText;

    expect(sameBirth && sameAfter, 'Different seeds must produce divergent outcomes').toBe(false);
    guard.assertClean();
  });

  test('T1-F04-03: all 8 isolated RNG streams visible and tracked in #/debug inspector', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      aiMode: 'offline',
      lifeSeed: 'EIGHT-STREAMS-42',
    });

    await advanceOneYear(page);
    await advanceOneYear(page);

    await gotoRoute(page, HASH_ROUTES.DEBUG);
    const debugText = await page.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();

    expect(debugText).toContain('EIGHT-STREAMS-42');
    for (const streamName of EIGHT_CANONICAL_STREAMS) {
      expect(debugText.toLowerCase(), `Missing RNG stream "${streamName}" in #/debug`).toContain(
        streamName
      );
    }

    guard.assertClean();
  });

  test('T1-F04-04: choice and probability resolution logged deterministically in RNGRecord', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      aiMode: 'offline',
      lifeSeed: 'OUTCOME-ROLL-55',
    });

    await advanceOneYear(page, { choiceStrategy: { type: 'first-enabled' } });
    await advanceOneYear(page, { choiceStrategy: { type: 'first-enabled' } });

    const exported = await exportCurrentSaveJson(page);
    const rngRecords = (exported.state.events.rngRecords ??
      exported.state.events.rngLogs ??
      []) as Array<Record<string, unknown>>;

    expect(rngRecords.length).toBeGreaterThan(0);
    for (const record of rngRecords) {
      expect(typeof record.stream).toBe('string');
      expect(typeof record.year).toBe('number');
    }

    guard.assertClean();
  });

  test('T1-F04-05: save -> browser reload preserves PRNG stream continuity across future turns', async ({
    browser,
  }) => {
    // Continuous run: Age 0 -> Age 6
    const ctx1 = await browser.newContext();
    const page1 = await ctx1.newPage();
    await clearBrowserPersistence(page1);
    await startNewLife(page1, {
      aiMode: 'offline',
      firstName: 'ต่อเนื่อง',
      lastName: 'ทดสอบ',
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: 'CONTINUITY-888',
    });
    await advanceToAge(page1, 6, { choiceStrategy: { type: 'index', index: 0 } });
    const continuousSnap = await readDashboardSnapshot(page1);
    await ctx1.close();

    // Split run: Age 0 -> Age 3 -> Save -> Reload -> Load -> Age 6
    const ctx2 = await browser.newContext();
    const page2 = await ctx2.newPage();
    await clearBrowserPersistence(page2);
    await startNewLife(page2, {
      aiMode: 'offline',
      firstName: 'ต่อเนื่อง',
      lastName: 'ทดสอบ',
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: 'CONTINUITY-888',
    });
    await advanceToAge(page2, 3, { choiceStrategy: { type: 'index', index: 0 } });
    await saveToSlot(page2, 1);
    await reloadPreservingSubpath(page2, HASH_ROUTES.SAVES);
    await loadFromSlot(page2, 1);
    await expect(page2.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();
    await advanceToAge(page2, 6, { choiceStrategy: { type: 'index', index: 0 } });
    const splitSnap = await readDashboardSnapshot(page2);
    await ctx2.close();

    assertDeterministicReplayMatch(continuousSnap, splitSnap);
  });
});
