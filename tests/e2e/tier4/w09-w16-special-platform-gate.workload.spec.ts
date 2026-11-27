import { expect, test } from '@playwright/test';
import {
  HASH_ROUTES,
  TEST_IDS,
  advanceOneYear,
  advanceToAge,
  advanceUntilDeath,
  assertBuddhistEraMatchesCE,
  assertExportedGameStateContract,
  assertNoHorizontalOverflow,
  assertReadableThaiTypographyAndContrast,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  configureSettings,
  continueAsLivingHeir,
  exportCurrentSaveJson,
  gotoRoute,
  importSaveJsonString,
  isDeathSummaryVisible,
  isEventModalVisible,
  loadFromSlot,
  readDashboardSnapshot,
  reloadPreservingSubpath,
  runProjectCliScript,
  saveToSlot,
  setOfflineMode,
  setViewportPreset,
  startNewLife,
  switchPrimaryTab,
} from '../helpers';
import { E2E_SEEDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';

test.describe(
  'Tier 4 Workloads W09-W16: Special Careers, Mobile, A11y, Multi-Mode & Release Gate @tier4',
  { tag: '@tier4' },
  () => {
    test.setTimeout(240_000);

    test('W09: Athlete / Sports Path -> Health Recovery -> Compendium & Life Summary', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, {
        mode: 'normal',
        birthProvince: SAMPLE_THAI_PROVINCES.CHONBURI,
        lifeSeed: 'W09-SPORTS-PRO-09',
        aiMode: 'offline',
      });

      await advanceToAge(page, 24);
      await switchPrimaryTab(page, 'career-edu');
      const careerText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
      expect(careerText).toMatch(/อาชีพ|งาน|การศึกษา/);
      await switchPrimaryTab(page, 'activities');

      const summary = await advanceUntilDeath(page, 120);
      expect(summary.deathCause.length).toBeGreaterThan(0);

      await page.getByTestId(TEST_IDS.BTN_NEW_LIFE_FROM_SUMMARY).click();
      await gotoRoute(page, HASH_ROUTES.COMPENDIUM);
      const compText = await page.getByTestId(TEST_IDS.SCREEN_COMPENDIUM).innerText();
      expect(compText.length).toBeGreaterThan(50);
      guard.assertClean();
    });

    test('W10: Community Organizer -> Civic / Political Career -> Life Summary', async ({ page }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, {
        mode: 'normal',
        birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
        lifeSeed: 'W10-CIVIC-POLITICS-10',
        aiMode: 'offline',
      });

      await advanceToAge(page, 35);
      await switchPrimaryTab(page, 'relationships');
      const relText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
      expect(relText.length).toBeGreaterThan(0);
      await switchPrimaryTab(page, 'career-edu');

      const summary = await advanceUntilDeath(page, 120);
      expect(summary.deathCause.length).toBeGreaterThan(0);
      guard.assertClean();
    });

    test('W11: STEM Scholar -> International Migration & High-Science Path -> Life Summary', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, {
        mode: 'normal',
        birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
        lifeSeed: 'W11-STEM-SPACE-11',
        aiMode: 'offline',
      });

      await advanceToAge(page, 26);
      const exported = await exportCurrentSaveJson(page);
      assertExportedGameStateContract(exported.state);
      expect(JSON.stringify(exported.state.people[exported.state.protagonistId])).toContain(
        SAMPLE_THAI_PROVINCES.CHIANG_MAI
      );

      await gotoRoute(page, HASH_ROUTES.PLAY);
      const summary = await advanceUntilDeath(page, 120);
      expect(summary.deathCause.length).toBeGreaterThan(0);
      guard.assertClean();
    });

    test('W12: Investor & Collector -> Finance/Assets Portfolio -> Life Summary', async ({ page }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, {
        mode: 'normal',
        birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
        lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
        aiMode: 'offline',
      });

      await advanceToAge(page, 30);
      await switchPrimaryTab(page, 'finance-assets');
      const finText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
      expect(finText).toMatch(/การเงิน|ทรัพย์สิน|เงินสด|มูลค่าสุทธิ/);

      const snap = await readDashboardSnapshot(page);
      assertStatsWithinCanonicalBounds(snap);

      const summary = await advanceUntilDeath(page, 120);
      expect(summary.deathCause.length).toBeGreaterThan(0);
      expect(Number.isFinite(summary.estateNetWorthTHB)).toBe(true);
      guard.assertClean();
    });

    test('W13: Mobile-First Portrait (390x844) Complete Birth-to-Death Touch Playthrough with Zero Overflow', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await setViewportPreset(page, 'mobile');
      await clearBrowserPersistence(page);

      await gotoRoute(page, HASH_ROUTES.HOME);
      await assertNoHorizontalOverflow(page);
      await assertReadableThaiTypographyAndContrast(page);

      await startNewLife(page, {
        mode: 'normal',
        firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
        lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
        birthProvince: SAMPLE_THAI_PROVINCES.PHUKET,
        lifeSeed: 'W13-MOBILE-PORTRAIT-13',
        aiMode: 'offline',
      });

      await assertNoHorizontalOverflow(page);
      await switchPrimaryTab(page, 'life');
      await assertNoHorizontalOverflow(page);
      await switchPrimaryTab(page, 'career-edu');
      await assertNoHorizontalOverflow(page);
      await switchPrimaryTab(page, 'relationships');
      await assertNoHorizontalOverflow(page);
      await switchPrimaryTab(page, 'finance-assets');
      await assertNoHorizontalOverflow(page);
      await switchPrimaryTab(page, 'activities');
      await assertNoHorizontalOverflow(page);

      await saveToSlot(page, 1);
      await assertNoHorizontalOverflow(page);
      await reloadPreservingSubpath(page, HASH_ROUTES.SAVES);
      await gotoRoute(page, HASH_ROUTES.PLAY);

      const summary = await advanceUntilDeath(page, 120);
      expect(summary.deathCause.length).toBeGreaterThan(0);
      await assertNoHorizontalOverflow(page);
      guard.assertClean();
    });

    test('W14: Desktop (1440x900) Dark Mode + Large Font + Reduced Motion + Keyboard-Only Full Life', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await setViewportPreset(page, 'desktop');
      await clearBrowserPersistence(page);

      await configureSettings(page, {
        theme: 'dark',
        fontScale: 'large',
        reducedMotion: true,
        minigameAutoResolve: true,
        aiMode: 'offline',
      });

      await startNewLife(page, {
        mode: 'normal',
        lifeSeed: 'W14-A11Y-KEYBOARD-14',
      });

      await assertReadableThaiTypographyAndContrast(page);
      await assertNoHorizontalOverflow(page);

      for (let year = 0; year < 120; year++) {
        if (await isDeathSummaryVisible(page)) {
          break;
        }
        const ageUpBtn = page.getByTestId(TEST_IDS.BTN_AGE_UP);
        await ageUpBtn.focus();
        await page.keyboard.press('Enter');

        for (let m = 0; m < 6; m++) {
          await page.waitForTimeout(30);
          if (await isDeathSummaryVisible(page)) break;
          if (await isEventModalVisible(page)) {
            const firstEnabled = page
              .locator('[data-testid^="event-choice-btn-"]:not([disabled])')
              .first();
            await firstEnabled.focus();
            await page.keyboard.press('Enter');
          } else {
            break;
          }
        }
      }

      await expect(page.getByTestId(TEST_IDS.MODAL_DEATH_SUMMARY)).toBeVisible();
      guard.assertClean();
    });

    test('W15: Multi-Mode Isolation Workload (Sandbox + Fantasy + Challenge) Preserves Slot & Achievement Boundaries', async ({
      page,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      // 1. Sandbox slot -> Slot 1
      await startNewLife(page, {
        mode: 'sandbox',
        lifeSeed: E2E_SEEDS.SANDBOX_MODE,
        aiMode: 'offline',
      });
      await advanceToAge(page, 3);
      await saveToSlot(page, 1);

      // 2. Normal + Fantasy + Outdoor -> Slot 2
      await startNewLife(page, {
        mode: 'normal',
        fantasyEnabled: true,
        outdoorEnabled: true,
        lifeSeed: E2E_SEEDS.FANTASY_MODE,
        aiMode: 'offline',
      });
      await advanceToAge(page, 3);
      await saveToSlot(page, 2);

      // 3. Challenge -> Slot 3
      await startNewLife(page, {
        mode: 'challenge',
        lifeSeed: E2E_SEEDS.CHALLENGE_MODE,
        aiMode: 'offline',
      });
      await advanceToAge(page, 3);
      await saveToSlot(page, 3);

      // Reload each slot and verify strict mode/flag isolation
      await loadFromSlot(page, 1);
      const s1 = await exportCurrentSaveJson(page);
      expect(s1.state.meta.mode).toBe('sandbox');

      await loadFromSlot(page, 2);
      const s2 = await exportCurrentSaveJson(page);
      expect(s2.state.meta.mode).toBe('normal');
      expect(s2.state.meta.fantasyEnabled).toBe(true);
      expect(s2.state.meta.outdoorEnabled).toBe(true);

      await loadFromSlot(page, 3);
      const s3 = await exportCurrentSaveJson(page);
      assertExportedGameStateContract(s3.state);
      expect(s3.state.meta.mode).toBe('challenge');

      await gotoRoute(page, HASH_ROUTES.ACHIEVEMENTS);
      const achText = await page.getByTestId(TEST_IDS.SCREEN_ACHIEVEMENTS).innerText();
      expect(achText.length).toBeGreaterThan(0);
      expect(achText).not.toMatch(/ปลดล็อกแล้ว.*100%|all unlocked/i);
      guard.assertClean();
    });

    test('W16: Offline-After-Load Full Birth-to-Heir Session + JSON Round-Trip + CLI sim:10k & verify:gate', async ({
      page,
      context,
    }) => {
      const guard = attachRuntimeGuard(page);
      await clearBrowserPersistence(page);

      await startNewLife(page, {
        mode: 'normal',
        firstName: SAMPLE_THAI_NAMES.HEIR.firstName,
        lastName: SAMPLE_THAI_NAMES.HEIR.lastName,
        birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
        lifeSeed: 'W16-OFFLINE-GATE-16',
        aiMode: 'offline',
      });

      await setOfflineMode(context, true);
      try {
        const summary = await advanceUntilDeath(page, 120);
        expect(summary.deathCause.length).toBeGreaterThan(0);

        if (summary.availableHeirIds.length > 0) {
          const heirSnap = await continueAsLivingHeir(page);
          assertBuddhistEraMatchesCE(heirSnap.yearBE, heirSnap.yearCE);
          await advanceOneYear(page);
        } else {
          await page.getByTestId(TEST_IDS.BTN_NEW_LIFE_FROM_SUMMARY).click();
          await startNewLife(page, {
            mode: 'normal',
            lifeSeed: 'W16-OFFLINE-SECOND-16',
          });
        }

        const exported = await exportCurrentSaveJson(page);
        assertExportedGameStateContract(exported.state);
        const reimported = await importSaveJsonString(page, exported.rawJson, {
          filename: 'w16-offline-roundtrip.json',
          expectSuccess: true,
        });
        expect(reimported.accepted).toBe(true);
      } finally {
        await setOfflineMode(context, false);
      }

      guard.assertClean();

      const simResult = await runProjectCliScript('sim:10k', [], { timeoutMs: 180_000 });
      expect(simResult.exitCode, `sim:10k failed: ${simResult.stderr}`).toBe(0);

      const gateResult = await runProjectCliScript('verify:gate', [], { timeoutMs: 120_000 });
      expect(gateResult.exitCode, `verify:gate failed: ${gateResult.stderr}`).toBe(0);
    });
  }
);
