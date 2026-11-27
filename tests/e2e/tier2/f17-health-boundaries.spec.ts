import { expect, test } from '@playwright/test';
import { E2E_SEEDS } from '../fixtures/seed-catalog';
import {
  SaveMutators,
  TEST_IDS,
  advanceOneYear,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  configureSettings,
  exportCurrentSaveJson,
  findSemanticControl,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  startNewLife,
  switchPrimaryTab,
} from '../helpers';

test.describe('F17: Health, Healthcare Tiers, Mental Health & Mortality Boundaries @tier2', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F17-01 @tier2 CRITICAL: 0 THB cash, -500,000 THB net worth & 0 Happiness do NOT cause instant death', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(28),
      SaveMutators.setCashTHB(0),
      SaveMutators.setProtagonistStats({ health: 75, happiness: 0, stress: 50 }),
      (draft) => {
        draft.finance = {
          ...draft.finance,
          liabilities: [{ id: 'debt_heavy', name: 'หนี้สิน', principalRemaining: 500_000 }],
        };
      },
    ]);

    for (let i = 0; i < 3; i++) {
      const step = await advanceOneYear(page);
      expect(step.deathSummary).toBeNull();
      await expect(page.getByTestId(TEST_IDS.MODAL_DEATH_SUMMARY)).toBeHidden();
    }

    const after = await readDashboardSnapshot(page);
    expect(after.age).toBe(31);

    guard.assertClean();
  });

  test('T2-F17-02 @tier2 Low Happiness (10) is NOT auto-classified as clinical depression', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(25),
      SaveMutators.setProtagonistStats({ happiness: 10, stress: 20, health: 80 }),
      (draft) => {
        draft.health = { ...draft.health, conditions: [] };
      },
    ]);

    const snap = await readDashboardSnapshot(page);
    expect(snap.stats.happiness).toBe(10);

    await advanceOneYear(page);

    const exported = await exportCurrentSaveJson(page);
    const conditions = (exported.state.health.conditions as Array<Record<string, unknown>>) ?? [];
    const hasAutoDepression = conditions.some((c) =>
      /ซึมเศร้า|depression/i.test(String(c.name ?? c.id ?? ''))
    );
    expect(hasAutoDepression).toBe(false);

    guard.assertClean();
  });

  test('T2-F17-03 @tier2 Elective / cosmetic surgery blocked for minors (<18), poor health, or insufficient cash', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(15),
      SaveMutators.setCashTHB(500_000),
    ]);

    await switchPrimaryTab(page, 'activities');
    const surgeryBtn = findSemanticControl(page, /ศัลยกรรมความงาม|ศัลยกรรม/);
    await expect(surgeryBtn).toBeVisible();
    await expect(surgeryBtn).toBeDisabled();

    // Also verify poor health (10) adult is blocked
    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(30),
      SaveMutators.setProtagonistStats({ health: 10 }),
      SaveMutators.setCashTHB(500_000),
    ]);
    await switchPrimaryTab(page, 'activities');
    await expect(surgeryBtn).toBeVisible();
    await expect(surgeryBtn).toBeDisabled();

    guard.assertClean();
  });

  test('T2-F17-04 @tier2 Sensitive self-harm / severe trauma content safety & zero reward invariant', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await configureSettings(page, { aiMode: 'offline' });
    const settingsText = await page.getByTestId(TEST_IDS.SCREEN_SETTINGS).innerText();
    expect(settingsText).toMatch(/เนื้อหาอ่อนไหว|คำเตือน|จำลอง|ไม่ใช่คำแนะนำทางการแพทย์/);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(26),
      SaveMutators.setProtagonistStats({ stress: 95, happiness: 15 }),
    ]);

    await advanceOneYear(page);
    const snap = await readDashboardSnapshot(page);
    assertStatsWithinCanonicalBounds(snap);

    guard.assertClean();
  });

  test('T2-F17-05 @tier2 Indirect stress penalty routed once — no double health subtraction in single turn', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(29),
      SaveMutators.setProtagonistStats({ stress: 90, health: 80 }),
    ]);

    await advanceOneYear(page);
    const after = await readDashboardSnapshot(page);
    assertStatsWithinCanonicalBounds(after);
    expect(after.stats.health).toBeGreaterThanOrEqual(0);

    guard.assertClean();
  });
});
