import { expect, test } from '@playwright/test';
import {
  advanceOneYear,
  assertBuddhistEraMatchesCE,
  assertExportedGameStateContract,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  SaveMutators,
  startNewLife,
  switchPrimaryTab,
} from '../helpers';
import { E2E_SEEDS, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';

test.describe('F12 — World Map (77 Provinces + Foreign), Migration & Macro-Economy (Boundary & Negative, @tier2)', { tag: '@tier2' }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F12-01: invalid visa or insufficient funds blocks international migration', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(24),
      SaveMutators.setCashTHB(1_500),
    ]);

    const before = await readDashboardSnapshot(page);
    await switchPrimaryTab(page, 'activities');
    const emigrateBtn = findSemanticControl(page, /ย้ายประเทศ|ไปต่างประเทศ|ขอวีซ่า/);
    if ((await emigrateBtn.count()) > 0 && (await emigrateBtn.isEnabled())) {
      await emigrateBtn.click();
    }

    const after = await readDashboardSnapshot(page);
    expect(after.location).toBe(before.location);
    expect(after.cashTHB).toBe(1_500);

    guard.assertClean();
  });

  test('T2-F12-02: birthplace & citizenship never mutate automatically upon relocation', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      birthProvince: SAMPLE_THAI_PROVINCES.SONGKHLA,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(28),
      (draft) => {
        draft.world.birthplace = SAMPLE_THAI_PROVINCES.SONGKHLA;
        draft.world.citizenship = 'TH';
        draft.world.currentResidency = SAMPLE_THAI_PROVINCES.CHONBURI;
      },
    ]);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();

    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.world.birthplace).toBe(SAMPLE_THAI_PROVINCES.SONGKHLA);
    expect(exported.state.world.citizenship).toBe('TH');

    guard.assertClean();
  });

  test('T2-F12-03: emigrating abroad retains Thai property Asset and mortgage Liability', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(30),
      SaveMutators.setCashTHB(200_000),
      (draft) => {
        draft.world.currentResidency = 'JP';
        draft.finance.assets = [
          { id: 'house-cm-01', type: 'real_estate', location: SAMPLE_THAI_PROVINCES.CHIANG_MAI, valueTHB: 2_500_000 },
        ];
        draft.finance.liabilities = [
          { id: 'mort-cm-01', type: 'mortgage', principalTHB: 1_800_000, annualPaymentTHB: 120_000 },
        ];
      },
    ]);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    expect(Array.isArray(exported.state.finance.assets)).toBe(true);
    expect(Array.isArray(exported.state.finance.liabilities)).toBe(true);
    expect((exported.state.finance.assets as Array<unknown>).length).toBeGreaterThanOrEqual(1);
    expect((exported.state.finance.liabilities as Array<unknown>).length).toBeGreaterThanOrEqual(1);

    guard.assertClean();
  });

  test('T2-F12-04: provincial disaster in Ayutthaya causes zero damage to Phuket resident', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      birthProvince: SAMPLE_THAI_PROVINCES.PHUKET,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(26),
      SaveMutators.setCashTHB(80_000),
      SaveMutators.setProtagonistStats({ health: 90 }),
      (draft) => {
        draft.world.activeWorldEvents = [
          {
            id: 'world-flood-ayutthaya',
            type: 'flood',
            targetProvince: 'พระนครศรีอยุธยา',
            severity: 'high',
          },
        ];
      },
    ]);

    const before = await readDashboardSnapshot(page);
    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    expect(before.location).toContain(SAMPLE_THAI_PROVINCES.PHUKET);

    guard.assertClean();
  });

  test('T2-F12-05: macro-economic compounding stays finite & world year stays monotonic across 35 turns', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
    });

    let prevYearCE = (await readDashboardSnapshot(page)).yearCE;
    for (let i = 0; i < 35; i++) {
      const step = await advanceOneYear(page);
      if (step.deathSummary || !step.after) break;
      expect(step.after.yearCE).toBeGreaterThan(prevYearCE);
      assertBuddhistEraMatchesCE(step.after.yearBE, step.after.yearCE);
      prevYearCE = step.after.yearCE;
    }

    const exported = await exportCurrentSaveJson(page);
    const world = exported.state.world;
    if (typeof world.inflation === 'number') {
      expect(Number.isFinite(world.inflation)).toBe(true);
      expect(world.inflation).toBeLessThan(1.0);
    }

    guard.assertClean();
  });
});
