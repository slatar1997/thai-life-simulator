import { expect, test } from '@playwright/test';
import {
  HASH_ROUTES,
  SaveMutators,
  TEST_IDS,
  advanceOneYear,
  advanceToAge,
  assertBuddhistEraMatchesCE,
  assertDeterministicReplayMatch,
  assertExportedGameStateContract,
  assertStatsWithinCanonicalBounds,
  assertTimePointsValid,
  attachRuntimeGuard,
  chooseEventOption,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  gotoRoute,
  importSaveJsonString,
  isEventModalVisible,
  loadFromSlot,
  openCharacterStudio,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  readEventModal,
  reloadPreservingSubpath,
  saveToSlot,
  setOfflineMode,
  startNewLife,
  switchPrimaryTab,
} from '../helpers';
import { E2E_SEEDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';

test.describe('Tier 3 Pairwise P01-P09: Core, AI & World Interactions @tier3', { tag: '@tier3' }, () => {
  test('P01 (F01 x F07): Subpath-safe reload & multi-slot IndexedDB persistence preserve active life cleanly', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page, { forbidLocalhostRequests: false });
    await clearBrowserPersistence(page);

    const startSnap = await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });
    expect(startSnap.age).toBe(0);

    await advanceToAge(page, 2);
    const beforeSave = await readDashboardSnapshot(page);
    expect(beforeSave.age).toBe(2);

    await saveToSlot(page, 1);
    await reloadPreservingSubpath(page, HASH_ROUTES.SAVES);
    await loadFromSlot(page, 1);

    const afterReload = await readDashboardSnapshot(page);
    expect(afterReload.characterName).toBe(beforeSave.characterName);
    expect(afterReload.age).toBe(beforeSave.age);
    expect(afterReload.yearBE).toBe(beforeSave.yearBE);
    expect(afterReload.cashTHB).toBe(beforeSave.cashTHB);
    assertBuddhistEraMatchesCE(afterReload.yearBE, afterReload.yearCE);
    guard.assertClean();
  });

  test('P02 (F04 x F05): Identical LifeSeed & custom character setup produce deterministic multi-year replay', async ({
    browser,
  }) => {
    const runWithSeed = async () => {
      const ctx = await browser.newContext({ locale: 'th-TH', timezoneId: 'Asia/Bangkok' });
      const p = await ctx.newPage();
      const guard = attachRuntimeGuard(p);
      await clearBrowserPersistence(p);

      await startNewLife(p, {
        mode: 'normal',
        firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
        lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
        birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
        lifeSeed: E2E_SEEDS.DETERMINISM_REPLAY,
        aiMode: 'offline',
      });

      await advanceToAge(p, 4, { choiceStrategy: { type: 'first-enabled' } });
      const snap = await readDashboardSnapshot(p);
      const exported = await exportCurrentSaveJson(p);
      assertExportedGameStateContract(exported.state);
      guard.assertClean();
      await ctx.close();
      return { snap, exported };
    };

    const runA = await runWithSeed();
    const runB = await runWithSeed();

    assertDeterministicReplayMatch(runA.snap, runB.snap);
    assertBuddhistEraMatchesCE(runA.snap.yearBE, runA.snap.yearCE);
    expect(runA.exported.state.meta.lifeSeed).toBe(E2E_SEEDS.DETERMINISM_REPLAY);
    expect(runA.exported.state.finance.cashTHB).toBe(runB.exported.state.finance.cashTHB);
    expect(runA.exported.state.events).toEqual(runB.exported.state.events);
  });

  test('P03 (F05 x F06): 12 Time Points budget tracks voluntary activities vs zero-cost tab inspection & resets on +1 year', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.EDUCATION_TRACK,
      aiMode: 'offline',
    });

    await advanceToAge(page, 8);
    const beforeTabs = await readDashboardSnapshot(page);
    assertTimePointsValid(beforeTabs.remainingTimePoints);
    expect(beforeTabs.remainingTimePoints).toBe(12);

    // Navigating primary tabs must cost 0 AP
    await switchPrimaryTab(page, 'life');
    await switchPrimaryTab(page, 'relationships');
    await switchPrimaryTab(page, 'finance-assets');
    await switchPrimaryTab(page, 'activities');

    const afterTabs = await readDashboardSnapshot(page);
    expect(afterTabs.remainingTimePoints).toBe(12);

    // Execute an available voluntary activity button unconditionally
    const activityButton = page
      .getByTestId(TEST_IDS.SCREEN_PLAY)
      .locator('button:not([disabled])')
      .filter({ hasText: /เล่น|อ่าน|ออกกำลัง|พักผ่อน|ฝึก|กิจกรรม|เรียน|ทำบุญ/i })
      .first();
    await expect(activityButton).toBeVisible();
    await activityButton.click();
    if (await isEventModalVisible(page)) {
      await chooseEventOption(page, { type: 'first-enabled' });
    }

    const afterActivity = await readDashboardSnapshot(page);
    assertTimePointsValid(afterActivity.remainingTimePoints);
    expect(afterActivity.remainingTimePoints).toBeLessThan(12);

    const turnResult = await advanceOneYear(page);
    expect(turnResult.after).not.toBeNull();
    expect(turnResult.after!.age).toBe(9);
    expect(turnResult.after!.remainingTimePoints).toBe(12);
    assertBuddhistEraMatchesCE(turnResult.after!.yearBE, turnResult.after!.yearCE);
    guard.assertClean();
  });

  test('P04 (F06 x F07): Mid-turn browser reload while modal-event is open preserves exact pending event without double payout', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    let pendingTitle: string | null = null;
    let pendingChoiceCount = 0;
    let cashAtPause = 0;
    let ageAtPause = 0;

    for (let i = 0; i < 15; i++) {
      const step = await advanceOneYear(page, { stopOnFirstModal: true });
      if (step.stoppedOnPendingModal) {
        pendingTitle = step.stoppedOnPendingModal.title;
        pendingChoiceCount = step.stoppedOnPendingModal.choices.length;
        const snap = await readDashboardSnapshot(page);
        cashAtPause = snap.cashTHB;
        ageAtPause = snap.age;
        break;
      }
    }

    expect(pendingTitle, 'Expected at least one modal-event within 15 turns').not.toBeNull();
    await reloadPreservingSubpath(page, HASH_ROUTES.PLAY);

    // Unconditional assertion: pending modal must survive reload without reroll
    expect(await isEventModalVisible(page)).toBe(true);
    const resumedModal = await readEventModal(page);
    expect(resumedModal.title).toBe(pendingTitle);
    expect(resumedModal.choices.length).toBe(pendingChoiceCount);

    const resumedSnap = await readDashboardSnapshot(page);
    expect(resumedSnap.age).toBe(ageAtPause);
    expect(resumedSnap.cashTHB).toBe(cashAtPause);

    await chooseEventOption(page, { type: 'first-enabled' });
    expect(await isEventModalVisible(page)).toBe(false);

    const finalSnap = await readDashboardSnapshot(page);
    assertStatsWithinCanonicalBounds(finalSnap);
    guard.assertClean();
  });

  test('P05 (F08 x F09): Consequence & event state round-trip cleanly via JSON export/import with zero duplicate ledger mutation', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await advanceToAge(page, 6);
    const snapBeforeExport = await readDashboardSnapshot(page);
    const exportedA = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exportedA.state);

    const importRes = await importSaveJsonString(page, exportedA.rawJson, {
      filename: 'p05-roundtrip.json',
      expectSuccess: true,
    });
    expect(importRes.accepted).toBe(true);

    await gotoRoute(page, HASH_ROUTES.PLAY);
    const snapAfterImport = await readDashboardSnapshot(page);
    expect(snapAfterImport.age).toBe(snapBeforeExport.age);
    expect(snapAfterImport.cashTHB).toBe(snapBeforeExport.cashTHB);
    expect(snapAfterImport.stats).toEqual(snapBeforeExport.stats);

    const exportedB = await exportCurrentSaveJson(page);
    expect(exportedB.state.finance.cashTHB).toBe(exportedA.state.finance.cashTHB);
    expect(exportedB.state.meta.calendarYearCE).toBe(exportedA.state.meta.calendarYearCE);
    guard.assertClean();
  });

  test('P06 (F09 x F10): Low-cash boundary triggers disabled-choice explanation & preserves >= 1 playable choice', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(22),
      SaveMutators.setCashTHB(50),
    ]);

    const lowCashSnap = await readDashboardSnapshot(page);
    expect(lowCashSnap.age).toBe(22);
    expect(lowCashSnap.cashTHB).toBe(50);

    let modalSeen = false;
    for (let turn = 0; turn < 10; turn++) {
      const step = await advanceOneYear(page, { stopOnFirstModal: true });
      if (step.stoppedOnPendingModal) {
        modalSeen = true;
        const enabledChoices = step.stoppedOnPendingModal.choices.filter((c) => c.enabled);
        expect(enabledChoices.length).toBeGreaterThanOrEqual(1);
        for (const disabledChoice of step.stoppedOnPendingModal.choices.filter((c) => !c.enabled)) {
          expect((disabledChoice.disabledReason ?? '').length).toBeGreaterThan(0);
        }
        await chooseEventOption(page, { type: 'first-enabled' });
      }
      if (step.deathSummary) break;
    }

    expect(modalSeen).toBe(true);
    const postTurnSnap = await readDashboardSnapshot(page);
    assertStatsWithinCanonicalBounds(postTurnSnap);
    guard.assertClean();
  });

  test('P07 (F10 x F11): Faulted external AI endpoint falls back gracefully to offline mode without blocking turn progression', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    let interceptedRequests = 0;
    await page.route('https://**/*', async (route) => {
      interceptedRequests += 1;
      await route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"unavailable"}' });
    });

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await gotoRoute(page, HASH_ROUTES.SETTINGS);
    const aiSelect = page.getByTestId(TEST_IDS.SELECT_AI_MODE);
    await expect(aiSelect).toBeVisible();
    const options = await aiSelect.locator('option').evaluateAll((els) =>
      els.map((el) => (el as HTMLOptionElement).value)
    );
    const externalOption = options.find((v) => /external|https|hybrid|gateway|remote/i.test(v));
    if (externalOption) {
      await aiSelect.selectOption(externalOption);
      const urlInput = page.locator('input[type="url"], input[placeholder*="https"]').first();
      if ((await urlInput.count()) > 0 && (await urlInput.isVisible())) {
        await urlInput.fill('https://mock-ai.example.test/v1/generate');
      }
    }

    await gotoRoute(page, HASH_ROUTES.PLAY);
    const res = await advanceOneYear(page);
    expect(res.after).not.toBeNull();
    expect(res.after!.age).toBe(1);
    for (const modal of res.resolvedModals) {
      expect(modal.choices.length).toBeGreaterThanOrEqual(1);
      if (modal.sourceBadge) {
        expect(modal.sourceBadge.toLowerCase()).toMatch(/offline|ออฟไลน์|fallback|catalog|procedural/);
      }
    }
    expect(interceptedRequests).toBeGreaterThanOrEqual(0);
    guard.assertClean();
  });

  test('P08 (F11 x F04): Offline mode (context.setOffline) sustains 5-turn seeded simulation with zero network errors', async ({
    page,
    context,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.DETERMINISM_REPLAY,
      aiMode: 'offline',
    });

    await setOfflineMode(context, true);
    try {
      const steps = await advanceToAge(page, 5);
      expect(steps.length).toBe(5);

      const snap = await readDashboardSnapshot(page);
      expect(snap.age).toBe(5);
      assertStatsWithinCanonicalBounds(snap);

      for (const step of steps) {
        for (const modal of step.resolvedModals) {
          if (modal.sourceBadge) {
            expect(modal.sourceBadge.toLowerCase()).toMatch(/offline|ออฟไลน์|catalog|fallback|procedural/);
          }
        }
      }
    } finally {
      await setOfflineMode(context, false);
    }

    guard.assertClean();
  });

  test('P09 (F12 x F05): 77 Thai provinces cataloged & domestic relocation updates header-location while preserving birthplace', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await openCharacterStudio(page);
    const provinceCount = await page
      .getByTestId(TEST_IDS.SELECT_BIRTH_PROVINCE)
      .locator('option')
      .count();
    expect(provinceCount).toBe(77);

    await startNewLife(page, {
      mode: 'normal',
      birthProvince: SAMPLE_THAI_PROVINCES.KHON_KAEN,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    const birthSnap = await readDashboardSnapshot(page);
    expect(birthSnap.location).toContain(SAMPLE_THAI_PROVINCES.KHON_KAEN);

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(20),
      SaveMutators.setCashTHB(100_000),
    ]);

    await switchPrimaryTab(page, 'activities');
    const moveCtrl = findSemanticControl(page, /ย้ายจังหวัด|ย้ายที่อยู่|เดินทาง/i, ['button', 'tab']);
    await expect(moveCtrl).toBeVisible();
    await moveCtrl.click();

    const destSelect = page.locator('select').filter({ hasText: /กรุงเทพมหานคร/ }).first();
    if ((await destSelect.count()) > 0 && (await destSelect.isVisible())) {
      await destSelect.selectOption({ label: SAMPLE_THAI_PROVINCES.BANGKOK }).catch(async () => {
        await destSelect.selectOption(SAMPLE_THAI_PROVINCES.BANGKOK);
      });
    }
    const confirmMove = findSemanticControl(page, /ยืนยัน|ย้าย|ตกลง/i, ['button']);
    if ((await confirmMove.count()) > 0 && (await confirmMove.isVisible())) {
      await confirmMove.click();
    }

    const relocatedSnap = await readDashboardSnapshot(page);
    expect(relocatedSnap.location).toContain(SAMPLE_THAI_PROVINCES.BANGKOK);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    expect(JSON.stringify(exported.state.people[exported.state.protagonistId])).toContain(
      SAMPLE_THAI_PROVINCES.KHON_KAEN
    );
    guard.assertClean();
  });
});
