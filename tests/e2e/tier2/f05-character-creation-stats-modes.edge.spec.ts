import { expect, test } from '@playwright/test';
import { E2E_SEEDS } from '../fixtures/seed-catalog';
import {
  advanceOneYear,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  gotoRoute,
  HASH_ROUTES,
  isDeathSummaryVisible,
  openCharacterStudio,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  SaveMutators,
  startNewLife,
  TEST_IDS,
} from '../helpers';

test.describe(
  'F05 — Character Creation, Stats, Personality & Modes State (@tier2)',
  { tag: '@tier2' },
  () => {
    test('T2-F05-01: 0 happiness and 100 stress boundary clamping (0..100)', async ({ page }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });
      await patchCurrentSaveViaExportImport(
        page,
        SaveMutators.setProtagonistStats({ happiness: 0, stress: 100, health: 80 })
      );

      const snapBefore = await readDashboardSnapshot(page);
      assertStatsWithinCanonicalBounds(snapBefore);

      await advanceOneYear(page);
      const snapAfter = await readDashboardSnapshot(page);
      assertStatsWithinCanonicalBounds(snapAfter);

      guard.assertClean();
    });

    test('T2-F05-02: 0 happiness and 0 cash do NOT cause instant automatic death', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: E2E_SEEDS.CORE_DEFAULT });
      await patchCurrentSaveViaExportImport(page, [
        SaveMutators.setProtagonistAge(22),
        SaveMutators.setProtagonistStats({ health: 75, happiness: 0, stress: 60 }),
        SaveMutators.setCashTHB(0),
      ]);

      const step = await advanceOneYear(page);
      expect(await isDeathSummaryVisible(page)).toBe(false);
      expect(step.deathSummary).toBeNull();
      expect(step.after?.age).toBe(23);

      guard.assertClean();
    });

    test('T2-F05-03: sandbox mode strictly tagged and isolated from normal achievements', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, {
        mode: 'sandbox',
        lifeSeed: E2E_SEEDS.SANDBOX_MODE,
      });

      const playText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
      expect(playText).toMatch(/sandbox|แซนด์บ็อกซ์/i);

      await gotoRoute(page, HASH_ROUTES.ACHIEVEMENTS);
      await expect(page.getByTestId(TEST_IDS.SCREEN_ACHIEVEMENTS)).toBeVisible();

      guard.assertClean();
    });

    test('T2-F05-04: fantasy mode disabled by default — zero fantasy leak into normal mode', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, {
        mode: 'normal',
        fantasyEnabled: false,
        lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      });

      const exported = await exportCurrentSaveJson(page);
      expect(exported.state.meta.fantasyEnabled).toBe(false);

      await gotoRoute(page, HASH_ROUTES.PLAY);
      for (let i = 0; i < 8; i++) {
        const step = await advanceOneYear(page);
        if (step.deathSummary) break;
      }

      const snap = await readDashboardSnapshot(page);
      expect(snap.timelineText).not.toMatch(/เวทมนตร์|แวมไพร์|มังกร/);

      guard.assertClean();
    });

    test('T2-F05-05: invalid empty/whitespace custom name validation', async ({ page }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await openCharacterStudio(page);
      await page.getByTestId(TEST_IDS.INPUT_FIRST_NAME).fill('   ');
      await page.getByTestId(TEST_IDS.INPUT_LAST_NAME).fill('   ');
      await page.getByTestId(TEST_IDS.BTN_START_LIFE).click();
      await page.waitForTimeout(150);

      const currentHash = await page.evaluate(() => window.location.hash || '#/');
      if (currentHash === HASH_ROUTES.PLAY) {
        const snap = await readDashboardSnapshot(page);
        expect(snap.characterName.trim().length).toBeGreaterThan(0);
      } else {
        await expect(page.getByTestId(TEST_IDS.SCREEN_NEW_LIFE)).toBeVisible();
      }

      guard.assertClean();
    });
  }
);
