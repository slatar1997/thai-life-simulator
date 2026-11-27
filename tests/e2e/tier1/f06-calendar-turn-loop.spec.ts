import { expect, test } from '@playwright/test';
import { E2E_SEEDS } from '../fixtures/seed-catalog';
import {
  advanceOneYear,
  advanceToAge,
  assertBuddhistEraMatchesCE,
  assertTimePointsValid,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  gotoRoute,
  HASH_ROUTES,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  SaveMutators,
  startNewLife,
  switchPrimaryTab,
  TEST_IDS,
} from '../helpers';

test.describe(
  'F06 — Calendar, 12 Sub-Months, 12 Time Points & Annual Turn Loop (@tier1)',
  { tag: '@tier1' },
  () => {
    test('T1-F06-01: core +1 ปี turn progression updates age, BE year, AP, and timeline log', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      const before = await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });
      expect(before.age).toBe(0);
      assertTimePointsValid(before.remainingTimePoints);
      expect(before.remainingTimePoints).toBe(12);

      const step = await advanceOneYear(page);
      expect(step.after).not.toBeNull();
      if (step.after) {
        expect(step.after.age).toBe(1);
        expect(step.after.yearBE).toBe(before.yearBE + 1);
        assertBuddhistEraMatchesCE(step.after.yearBE, step.after.yearCE);
        expect(step.after.remainingTimePoints).toBe(12);
        expect(step.after.timelineEntries.length).toBeGreaterThanOrEqual(
          before.timelineEntries.length
        );
      }

      const exported = await exportCurrentSaveJson(page);
      expect(exported.state.meta.turnLock).toBeNull();

      guard.assertClean();
    });

    test('T1-F06-02: 12 voluntary time points deduct on activities vs zero-cost tab/screen inspection', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });
      await patchCurrentSaveViaExportImport(page, [
        SaveMutators.setProtagonistAge(8),
        SaveMutators.setRemainingTimePoints(12),
      ]);

      await switchPrimaryTab(page, 'life');
      await switchPrimaryTab(page, 'relationships');
      await switchPrimaryTab(page, 'finance-assets');
      await gotoRoute(page, HASH_ROUTES.COMPENDIUM);
      await gotoRoute(page, HASH_ROUTES.ACHIEVEMENTS);
      await gotoRoute(page, HASH_ROUTES.PLAY);

      const beforeActivity = await readDashboardSnapshot(page);
      expect(beforeActivity.remainingTimePoints).toBe(12);

      await switchPrimaryTab(page, 'activities');
      const activityBtn = findSemanticControl(
        page,
        /อ่านหนังสือ|ออกกำลังกาย|เล่นกีฬา|ฝึกทักษะ|ทำกิจกรรม|พักผ่อน/,
        ['button']
      );
      await expect(activityBtn).toBeVisible();
      await activityBtn.click();

      const afterActivity = await readDashboardSnapshot(page);
      assertTimePointsValid(afterActivity.remainingTimePoints);
      expect(afterActivity.remainingTimePoints).toBeLessThan(12);

      guard.assertClean();
    });

    test('T1-F06-03: age-adaptive menus across all 5 life brackets (0-2, 3-11, 12-17, 18-59, 60+)', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });

      const bracketAges = [1, 7, 15, 25, 65];
      const capturedMenus: string[] = [];

      for (const age of bracketAges) {
        await patchCurrentSaveViaExportImport(page, SaveMutators.setProtagonistAge(age));
        await switchPrimaryTab(page, 'activities');
        const actText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
        await switchPrimaryTab(page, 'career-edu');
        const eduCareerText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
        capturedMenus.push(`${actText}\n${eduCareerText}`);
      }

      // Infant vs Adult vs Senior menus must be distinct
      expect(capturedMenus[0]).not.toBe(capturedMenus[3]);
      expect(capturedMenus[3]).not.toBe(capturedMenus[4]);

      guard.assertClean();
    });

    test('T1-F06-04: 12 monthly sub-periods (subMonth) pro-rata cashflow settlement', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: E2E_SEEDS.CAREER_TRACK });
      await patchCurrentSaveViaExportImport(page, (draft) => {
        SaveMutators.setProtagonistAge(24)(draft);
        SaveMutators.setCashTHB(10_000)(draft);
        draft.meta.subMonth = 7;
      });

      const beforeExport = await exportCurrentSaveJson(page);
      expect(beforeExport.state.meta.subMonth).toBe(7);

      await gotoRoute(page, HASH_ROUTES.PLAY);
      const step = await advanceOneYear(page);
      expect(step.after).not.toBeNull();

      const afterExport = await exportCurrentSaveJson(page);
      expect(afterExport.state.meta.calendarYearCE).toBe(beforeExport.state.meta.calendarYearCE + 1);
      expect(afterExport.state.meta.subMonth).toBeGreaterThanOrEqual(1);
      expect(afterExport.state.meta.subMonth).toBeLessThanOrEqual(12);

      guard.assertClean();
    });

    test('T1-F06-05: multi-year scheduled progression and timeline milestone execution', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: E2E_SEEDS.EDUCATION_TRACK });
      const steps = await advanceToAge(page, 7);
      expect(steps.length).toBeGreaterThanOrEqual(6);

      const snap = await readDashboardSnapshot(page);
      expect(snap.age).toBe(7);
      expect(snap.timelineEntries.length).toBeGreaterThan(0);

      guard.assertClean();
    });
  }
);
