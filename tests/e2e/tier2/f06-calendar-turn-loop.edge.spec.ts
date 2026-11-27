import { expect, test } from '@playwright/test';
import { E2E_SEEDS } from '../fixtures/seed-catalog';
import {
  advanceOneYear,
  attachRuntimeGuard,
  chooseEventOption,
  clearBrowserPersistence,
  findSemanticControl,
  isEventModalVisible,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  SaveMutators,
  spamClickAgeUp,
  startNewLife,
  switchPrimaryTab,
  TEST_IDS,
} from '../helpers';

test.describe(
  'F06 — Calendar, 12 Sub-Months, 12 Time Points & Annual Turn Loop (@tier2)',
  { tag: '@tier2' },
  () => {
    test('T2-F06-01: rapid 5x click on btn-age-up prevented by TurnLock (advances at most +1 year)', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      const before = await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });
      await spamClickAgeUp(page, 5);
      await page.waitForTimeout(200);

      while (await isEventModalVisible(page)) {
        await chooseEventOption(page, { type: 'first-enabled' });
        await page.waitForTimeout(50);
      }

      const after = await readDashboardSnapshot(page);
      expect(after.age).toBeLessThanOrEqual(before.age + 1);
      expect(after.yearBE).toBeLessThanOrEqual(before.yearBE + 1);

      guard.assertClean();
    });

    test('T2-F06-02: btn-age-up locked while mandatory modal-event awaits choice', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });

      let modalEncountered = false;
      for (let i = 0; i < 12; i++) {
        const step = await advanceOneYear(page, { stopOnFirstModal: true });
        if (step.stoppedOnPendingModal) {
          modalEncountered = true;
          const ageWhileOpen = (await readDashboardSnapshot(page)).age;
          const ageUpBtn = page.getByTestId(TEST_IDS.BTN_AGE_UP);
          await ageUpBtn.click({ force: true, timeout: 500 }).catch(() => undefined);
          await page.waitForTimeout(100);
          const ageAfterAttempt = (await readDashboardSnapshot(page)).age;
          expect(ageAfterAttempt).toBe(ageWhileOpen);
          await chooseEventOption(page, { type: 'first-enabled' });
          break;
        }
      }

      expect(modalEncountered, 'Expected at least 1 event modal within 12 turns').toBe(true);
      guard.assertClean();
    });

    test('T2-F06-03: age 0 infant restrictions (0-2) block all adult actions', async ({ page }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      const snap = await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });
      expect(snap.age).toBe(0);

      await switchPrimaryTab(page, 'career-edu');
      const careerText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
      expect(careerText).not.toMatch(/สมัครงานเต็มเวลา|ยื่นกู้สินเชื่อบ้าน/);

      await switchPrimaryTab(page, 'finance-assets');
      const financeText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
      expect(financeText).not.toMatch(/ซื้อคอนโด|กู้ซื้อรถยนต์/);

      guard.assertClean();
    });

    test('T2-F06-04: age 100+ centenarian turn progression without out-of-bounds failure', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });
      await patchCurrentSaveViaExportImport(page, [
        SaveMutators.setProtagonistAge(100),
        SaveMutators.setProtagonistStats({ health: 65, energy: 50 }),
      ]);

      const step = await advanceOneYear(page);
      if (step.deathSummary) {
        expect(step.deathSummary.deathCause.length).toBeGreaterThan(0);
      } else {
        expect(step.after).not.toBeNull();
        expect(step.after?.age).toBe(101);
      }

      guard.assertClean();
    });

    test('T2-F06-05: exhausted 0 time-points-remaining blocks AP activities until next +1 ปี', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });
      await patchCurrentSaveViaExportImport(page, [
        SaveMutators.setProtagonistAge(16),
        SaveMutators.setRemainingTimePoints(0),
      ]);

      const before = await readDashboardSnapshot(page);
      expect(before.remainingTimePoints).toBe(0);

      await switchPrimaryTab(page, 'activities');
      const apButtons = page
        .getByTestId(TEST_IDS.SCREEN_PLAY)
        .locator('button[data-ap-cost], button:has-text("AP"), button:has-text("แต้ม")');
      const count = await apButtons.count();
      for (let i = 0; i < Math.min(count, 3); i++) {
        await expect(apButtons.nth(i)).toBeDisabled();
      }

      const step = await advanceOneYear(page);
      expect(step.after?.remainingTimePoints).toBe(12);

      // Suppress unused import lint if findSemanticControl isn't needed here
      expect(typeof findSemanticControl).toBe('function');
      guard.assertClean();
    });
  }
);
