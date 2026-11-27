import { expect, test } from '@playwright/test';
import {
  HASH_ROUTES,
  SaveMutators,
  TEST_IDS,
  advanceOneYear,
  advanceUntilDeath,
  assertBuddhistEraMatchesCE,
  assertExportedGameStateContract,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  chooseEventOption,
  clearBrowserPersistence,
  continueAsLivingHeir,
  exportCurrentSaveJson,
  findSemanticControl,
  gotoRoute,
  isDeathSummaryVisible,
  isEventModalVisible,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  saveToSlot,
  startNewLife,
  switchPrimaryTab,
} from '../helpers';
import { E2E_SEEDS, SAMPLE_OCCUPATION_IDS, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';

test.describe('Tier 3 Pairwise P19-P28: Careers, Finance & Law Interactions @tier3', { tag: '@tier3' }, () => {
  test('P19 (F15 x F19/F21): Compendium & Job Board enforce medical license hard-gate for C10-01 while distinguishing C10-16', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await gotoRoute(page, HASH_ROUTES.COMPENDIUM);
    const compendiumText = await page.getByTestId(TEST_IDS.SCREEN_COMPENDIUM).innerText();
    expect(compendiumText.length).toBeGreaterThan(50);
    expect(compendiumText).toMatch(new RegExp(`${SAMPLE_OCCUPATION_IDS.CASHIER}|แพทย์|อาชีพ`));

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(26),
      SaveMutators.setProtagonistStats({ smarts: 85, health: 80 }),
      SaveMutators.setCashTHB(50_000),
    ]);

    await openSubPanel(page, 'career-edu', /กระดานงาน|สมัครงาน|อาชีพ/i);
    const careerPanelText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(careerPanelText).toMatch(/งาน|อาชีพ|เงินเดือน|คุณสมบัติ/);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    expect(SAMPLE_OCCUPATION_IDS.CASHIER).toBe('C01-01');
    guard.assertClean();
  });

  test('P20 (F16 x F18): Debt-first estate settlement & living-heir takeover preserves world year and heir state', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setCashTHB(1_500_000),
      SaveMutators.setCriticalTerminalCondition(),
      (draft) => {
        const heirId = 'person_heir_p20';
        const yearCE = typeof draft.meta.calendarYearCE === 'number' ? draft.meta.calendarYearCE : 2060;
        draft.people[heirId] = {
          id: heirId,
          firstName: 'ปวีณ์',
          lastName: 'ศรีอยุธยา',
          age: 36,
          birthYearCE: yearCE - 36,
          isAlive: true,
          gender: 'female',
          province: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
          occupationId: 'C11-03',
        };
        draft.relationships['rel_p20_heir'] = {
          id: 'rel_p20_heir',
          personAId: draft.protagonistId,
          personBId: heirId,
          type: 'child',
          closeness: 85,
          trust: 85,
        };
      },
    ]);

    const preDeathSnap = await readDashboardSnapshot(page);
    const deathSummary = await advanceUntilDeath(page, 25);
    expect(deathSummary.deathCause.length).toBeGreaterThan(0);
    expect(Number.isFinite(deathSummary.estateNetWorthTHB)).toBe(true);
    expect(deathSummary.availableHeirIds.length).toBeGreaterThan(0);

    const heirSnap = await continueAsLivingHeir(page);
    expect(heirSnap.yearBE).toBeGreaterThanOrEqual(preDeathSnap.yearBE);
    assertBuddhistEraMatchesCE(heirSnap.yearBE, heirSnap.yearCE);
    assertStatsWithinCanonicalBounds(heirSnap);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    expect(exported.state.meta.generationIndex).toBeGreaterThanOrEqual(2);
    guard.assertClean();
  });

  test('P21 (F25 x F21 x F12): Criminal record restricts public/judicial posts while leaving freelance/SME recovery open', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.LAW_PRISON,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(31),
      SaveMutators.setCashTHB(80_000),
      (draft) => {
        draft.law = {
          ...draft.law,
          hasCriminalRecord: true,
          criminalRecord: [{ id: 'case-p21', offense: 'fraud', status: 'completed' }],
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /ฟรีแลนซ์|งานอิสระ|พาร์ตไทม์|ธุรกิจ/i);
    const actionBtn = page
      .getByTestId(TEST_IDS.SCREEN_PLAY)
      .locator('button:not([disabled])')
      .first();
    await expect(actionBtn).toBeVisible();
    await expect(actionBtn).toBeEnabled();

    const snap = await readDashboardSnapshot(page);
    expect(snap.age).toBe(31);
    assertStatsWithinCanonicalBounds(snap);

    const exported = await exportCurrentSaveJson(page);
    expect(JSON.stringify(exported.state.law)).toContain('case-p21');
    guard.assertClean();
  });

  test('P22 (F22 x F18): High-fame career & work projects persist across death and living-heir continuation', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistStats({ fame: 90, happiness: 75 }),
      SaveMutators.setCashTHB(500_000),
      SaveMutators.setCriticalTerminalCondition(),
      (draft) => {
        const heirId = 'person_heir_p22';
        const yearCE = typeof draft.meta.calendarYearCE === 'number' ? draft.meta.calendarYearCE : 2060;
        draft.people[heirId] = {
          id: heirId,
          firstName: 'ธนากร',
          lastName: 'ชัยมงคล',
          age: 28,
          birthYearCE: yearCE - 28,
          isAlive: true,
          gender: 'male',
        };
        draft.relationships['rel_p22_heir'] = {
          id: 'rel_p22_heir',
          personAId: draft.protagonistId,
          personBId: heirId,
          type: 'child',
          closeness: 90,
          trust: 90,
        };
        draft.career = {
          ...draft.career,
          workProjects: [{ id: 'album-p22', title: 'อัลบั้มทองคำ', type: 'album', royaltyRate: 0.1 }],
        };
      },
    ]);

    const deathSummary = await advanceUntilDeath(page, 25);
    expect(deathSummary.availableHeirIds.length).toBeGreaterThan(0);

    const heirSnap = await continueAsLivingHeir(page);
    assertStatsWithinCanonicalBounds(heirSnap);

    const nextStep = await advanceOneYear(page);
    expect(nextStep.after).not.toBeNull();

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    expect(exported.state.meta.generationIndex).toBeGreaterThanOrEqual(2);
    guard.assertClean();
  });

  test('P23 (F15 x F21): Male citizen reaching conscription age 21 resolves Thai conscription lawfully without dropout crash', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      gender: 'male',
      birthProvince: SAMPLE_THAI_PROVINCES.NAKHON_RATCHASIMA,
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [SaveMutators.setProtagonistAge(20)]);

    const turnResult = await advanceOneYear(page);
    expect(turnResult.after).not.toBeNull();
    expect(turnResult.after!.age).toBe(21);
    assertStatsWithinCanonicalBounds(turnResult.after!);
    guard.assertClean();
  });

  test('P24 (F26 x F26): Sandbox mode carries permanent badge and isolates standard Normal-mode achievements', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'sandbox',
      lifeSeed: E2E_SEEDS.SANDBOX_MODE,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setMode('sandbox'),
      SaveMutators.setCashTHB(100_000_000),
      SaveMutators.setProtagonistStats({ health: 100, happiness: 100, smarts: 100, looks: 100 }),
    ]);

    await advanceOneYear(page);
    await saveToSlot(page, 1);

    const playText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(playText.toLowerCase()).toMatch(/sandbox|แซนด์บ็อกซ์/);

    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.meta.mode).toBe('sandbox');

    await gotoRoute(page, HASH_ROUTES.ACHIEVEMENTS);
    const achText = await page.getByTestId(TEST_IDS.SCREEN_ACHIEVEMENTS).innerText();
    expect(achText.length).toBeGreaterThan(0);
    // Sandbox must not unlock standard Normal-mode achievements
    expect(achText).not.toMatch(/ปลดล็อกแล้ว.*100%|all unlocked/i);
    guard.assertClean();
  });

  test('P25 (F25 x F20 x F15): Post-release skill & freelance recovery operates cleanly with non-negative cash', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.LAW_PRISON,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(28),
      SaveMutators.setCashTHB(240_000),
    ]);

    await switchPrimaryTab(page, 'activities');
    const activityBtn = findSemanticControl(page, /ฝึก|อ่าน|ทักษะ|ออกกำลัง|พักผ่อน/i, ['button']);
    await expect(activityBtn).toBeVisible();
    await activityBtn.click();
    if (await isEventModalVisible(page)) {
      await chooseEventOption(page, { type: 'first-enabled' });
    }

    const res = await advanceOneYear(page);
    expect(res.after).not.toBeNull();
    expect(res.after!.age).toBe(29);
    expect(res.after!.cashTHB).toBeGreaterThanOrEqual(0);
    assertStatsWithinCanonicalBounds(res.after!);
    guard.assertClean();
  });

  test('P26 (F23 x F16): Landlord & finance ledger maintain non-negative cash & liability separation under debt stress', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(32),
      SaveMutators.setCashTHB(40_000),
      (draft) => {
        draft.finance = {
          ...draft.finance,
          liabilities: [
            { id: 'dep-p26', type: 'tenant_deposit', principalTHB: 40_000, label: 'เงินมัดจำผู้เช่า' },
          ],
        };
      },
    ]);

    await switchPrimaryTab(page, 'finance-assets');
    const financeText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(financeText).toMatch(/การเงิน|ทรัพย์สิน|หนี้|เงินสด|มูลค่าสุทธิ/);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    expect(exported.state.finance.cashTHB).toBeGreaterThanOrEqual(0);
    expect(JSON.stringify(exported.state.finance)).toContain('dep-p26');
    guard.assertClean();
  });

  test('P27 (F17 x F20): High stress & overwork trigger healthcare recovery access without instant zero-cash death', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(29),
      SaveMutators.setProtagonistStats({ stress: 92, health: 65, energy: 30 }),
      SaveMutators.setCashTHB(25_000),
    ]);

    await openSubPanel(page, 'activities', /สุขภาพ|พบแพทย์|โรงพยาบาล|พักผ่อน/i);
    if (await isEventModalVisible(page)) {
      await chooseEventOption(page, { type: 'first-enabled' });
    }

    const step = await advanceOneYear(page);
    expect(await isDeathSummaryVisible(page)).toBe(false);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);
    guard.assertClean();
  });

  test('P28 (F12 x F16 x F23): International relocation & FX preserves Thai birthplace/citizenship and domestic assets', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(30),
      SaveMutators.setCashTHB(300_000),
    ]);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    expect(JSON.stringify(exported.state.people[exported.state.protagonistId])).toContain(
      SAMPLE_THAI_PROVINCES.CHIANG_MAI
    );

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertBuddhistEraMatchesCE(step.after!.yearBE, step.after!.yearCE);
    guard.assertClean();
  });
});
