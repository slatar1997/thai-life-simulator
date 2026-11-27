import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  advanceOneYear,
  advanceToAge,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  gotoRoute,
  HASH_ROUTES,
  importSaveJsonString,
  loadFromSlot,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  reloadPreservingSubpath,
  SaveMutators,
  saveToSlot,
  startNewLife,
  TEST_IDS,
} from '../helpers';

test.describe(
  'F07 — Crash-Safe IndexedDB Persistence, Migrations & Export/Import (@tier1)',
  { tag: '@tier1' },
  () => {
    test('T1-F07-01: IndexedDB auto-save and btn-continue-life across browser reload', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, {
        firstName: 'ธีรภัทร',
        lastName: 'วัฒนา',
        lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      });
      await advanceToAge(page, 2);
      const beforeReload = await readDashboardSnapshot(page);

      await gotoRoute(page, HASH_ROUTES.HOME);
      await reloadPreservingSubpath(page, HASH_ROUTES.HOME);

      const continueBtn = page.getByTestId(TEST_IDS.BTN_CONTINUE_LIFE);
      await expect(continueBtn).toBeVisible();
      await continueBtn.click();
      await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();

      const afterReload = await readDashboardSnapshot(page);
      expect(afterReload.characterName).toBe(beforeReload.characterName);
      expect(afterReload.age).toBe(2);
      expect(afterReload.yearBE).toBe(beforeReload.yearBE);
      expect(afterReload.cashTHB).toBe(beforeReload.cashTHB);

      guard.assertClean();
    });

    test('T1-F07-02: multi-slot save and load isolation (Slot 1 vs Slot 2)', async ({ page }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, {
        firstName: 'นภา',
        lastName: 'สายชล',
        birthProvince: SAMPLE_THAI_PROVINCES.PHUKET,
        lifeSeed: 'SLOT-1-SEED',
      });
      await advanceToAge(page, 3);
      await saveToSlot(page, 1);

      await startNewLife(page, {
        firstName: 'เมธา',
        lastName: 'ภูผา',
        birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
        lifeSeed: 'SLOT-2-SEED',
      });
      await advanceToAge(page, 1);
      await saveToSlot(page, 2);

      await loadFromSlot(page, 1);
      await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();
      const slot1Snap = await readDashboardSnapshot(page);
      expect(slot1Snap.characterName).toContain('นภา');
      expect(slot1Snap.location).toContain(SAMPLE_THAI_PROVINCES.PHUKET);
      expect(slot1Snap.age).toBe(3);

      await loadFromSlot(page, 2);
      await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();
      const slot2Snap = await readDashboardSnapshot(page);
      expect(slot2Snap.characterName).toContain('เมธา');
      expect(slot2Snap.location).toContain(SAMPLE_THAI_PROVINCES.CHIANG_MAI);
      expect(slot2Snap.age).toBe(1);

      guard.assertClean();
    });

    test('T1-F07-03: JSON save export and import across clean browser context', async ({
      browser,
    }) => {
      const ctx1 = await browser.newContext();
      const page1 = await ctx1.newPage();
      await clearBrowserPersistence(page1);

      await startNewLife(page1, {
        firstName: 'ข้ามบริบท',
        lastName: 'ส่งออก',
        lifeSeed: 'CROSS-CONTEXT-01',
      });
      await advanceToAge(page1, 4);
      const snap1 = await readDashboardSnapshot(page1);
      const exported = await exportCurrentSaveJson(page1);
      await ctx1.close();

      const ctx2 = await browser.newContext();
      const page2 = await ctx2.newPage();
      const guard2 = attachRuntimeGuard(page2);
      await clearBrowserPersistence(page2);

      await importSaveJsonString(page2, exported.rawJson, {
        filename: 'cross-context.json',
        expectSuccess: true,
      });
      await gotoRoute(page2, HASH_ROUTES.PLAY);
      const snap2 = await readDashboardSnapshot(page2);

      expect(snap2.characterName).toBe(snap1.characterName);
      expect(snap2.age).toBe(4);
      expect(snap2.yearBE).toBe(snap1.yearBE);
      expect(snap2.cashTHB).toBe(snap1.cashTHB);

      guard2.assertClean();
      await ctx2.close();
    });

    test('T1-F07-04: snapshot Time-Rewind branching in sandbox mode', async ({ page }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, {
        mode: 'sandbox',
        lifeSeed: E2E_SEEDS.SANDBOX_MODE,
      });

      await advanceToAge(page, 3);
      const age3Snap = await readDashboardSnapshot(page);
      await saveToSlot(page, 1);

      await gotoRoute(page, HASH_ROUTES.PLAY);
      await advanceToAge(page, 5);
      const age5Snap = await readDashboardSnapshot(page);
      expect(age5Snap.age).toBe(5);

      await gotoRoute(page, HASH_ROUTES.SAVES);
      const rewindBtn = findSemanticControl(page, /ย้อนเวลา|rewind|snapshot|โหลด/i, ['button']);
      await expect(rewindBtn).toBeVisible();
      await rewindBtn.click();

      await gotoRoute(page, HASH_ROUTES.PLAY);
      const rewoundSnap = await readDashboardSnapshot(page);
      expect(rewoundSnap.age).toBe(3);
      expect(rewoundSnap.yearBE).toBe(age3Snap.yearBE);

      guard.assertClean();
    });

    test('T1-F07-05: legacy schemaVersion 0 forward migration upgrades state cleanly', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, { lifeSeed: 'MIGRATION-V0-TEST' });
      await patchCurrentSaveViaExportImport(
        page,
        SaveMutators.downgradeSchemaVersion(0, { stripAiAndRngLogs: true })
      );

      await gotoRoute(page, HASH_ROUTES.PLAY);
      const step = await advanceOneYear(page);
      expect(step.after).not.toBeNull();

      const reExported = await exportCurrentSaveJson(page);
      expect(reExported.state.meta.schemaVersion).toBeGreaterThanOrEqual(1);

      guard.assertClean();
    });
  }
);
