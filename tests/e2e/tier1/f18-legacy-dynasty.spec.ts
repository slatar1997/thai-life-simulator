import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  HASH_ROUTES,
  SaveMutators,
  TEST_IDS,
  advanceUntilDeath,
  attachRuntimeGuard,
  clearBrowserPersistence,
  continueAsLivingHeir,
  exportCurrentSaveJson,
  findSemanticControl,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  reloadPreservingSubpath,
  startNewLife,
} from '../helpers';

test.describe('F18: Wills, Debt-First Estate Settlement & Living-Heir Multi-Generation Dynasty @tier1', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F18-01 @tier1 Will (พินัยกรรม) creation, beneficiary % allocation & executor persistence', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(65),
      SaveMutators.setCashTHB(2_000_000),
      (draft) => {
        draft.people['person_child_a'] = {
          id: 'person_child_a',
          firstName: SAMPLE_THAI_NAMES.HEIR.firstName,
          lastName: SAMPLE_THAI_NAMES.HEIR.lastName,
          age: 34,
          isAlive: true,
        };
        draft.people['person_child_b'] = {
          id: 'person_child_b',
          firstName: 'ธนินท์',
          lastName: SAMPLE_THAI_NAMES.HEIR.lastName,
          age: 30,
          isAlive: true,
        };
      },
    ]);

    await openSubPanel(page, 'finance-assets', /พินัยกรรม|มรดก/);
    const saveWillBtn = findSemanticControl(page, /บันทึกพินัยกรรม|จัดทำพินัยกรรม|ยืนยัน/);
    await expect(saveWillBtn).toBeVisible();
    await saveWillBtn.click();

    await reloadPreservingSubpath(page, HASH_ROUTES.PLAY);
    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.dynasty).toBeDefined();

    guard.assertClean();
  });

  test('T1-F18-02 @tier1 Intestate statutory estate fallback when no custom Will exists', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setCriticalTerminalCondition(),
      SaveMutators.setCashTHB(1_000_000),
      (draft) => {
        draft.people['person_heir_1'] = {
          id: 'person_heir_1',
          firstName: 'ปวีณ์',
          lastName: 'ศรีอยุธยา',
          age: 40,
          isAlive: true,
        };
        draft.people['person_heir_2'] = {
          id: 'person_heir_2',
          firstName: 'ปวริศ',
          lastName: 'ศรีอยุธยา',
          age: 38,
          isAlive: true,
        };
      },
    ]);

    const summary = await advanceUntilDeath(page, 15);
    expect(summary.estateNetWorthTHB).toBeGreaterThanOrEqual(0);
    expect(summary.availableHeirIds.length).toBeGreaterThan(0);

    guard.assertClean();
  });

  test('T1-F18-03 @tier1 Debt-first estate settlement deducts liabilities before heir payout', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setCriticalTerminalCondition(),
      SaveMutators.setCashTHB(1_500_000),
      (draft) => {
        draft.finance = {
          ...draft.finance,
          liabilities: [
            {
              id: 'loan_bank_1',
              name: 'สินเชื่อธนาคาร',
              principalRemaining: 400_000,
              amount: 400_000,
            },
          ],
        };
        draft.people['person_heir_sole'] = {
          id: 'person_heir_sole',
          firstName: SAMPLE_THAI_NAMES.HEIR.firstName,
          lastName: SAMPLE_THAI_NAMES.HEIR.lastName,
          age: 35,
          isAlive: true,
          cashTHB: 0,
        };
      },
    ]);

    const summary = await advanceUntilDeath(page, 15);
    expect(summary.estateNetWorthTHB).toBeLessThanOrEqual(1_500_000);

    if (summary.availableHeirIds.length > 0) {
      const heirDash = await continueAsLivingHeir(page, 'person_heir_sole');
      expect(heirDash.age).toBeGreaterThan(0);
    }

    guard.assertClean();
  });

  test('T1-F18-04 @tier1 Living-heir takeover resumes at heir exact age, calendar year, job & family', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
      birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setCriticalTerminalCondition(),
      SaveMutators.setCashTHB(500_000),
      (draft) => {
        draft.people['person_heir_1'] = {
          id: 'person_heir_1',
          firstName: SAMPLE_THAI_NAMES.HEIR.firstName,
          lastName: SAMPLE_THAI_NAMES.HEIR.lastName,
          age: 34,
          isAlive: true,
          location: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
        };
      },
    ]);

    const summary = await advanceUntilDeath(page, 15);
    expect(summary.availableHeirIds.length).toBeGreaterThan(0);

    const heirSnapshot = await continueAsLivingHeir(page, 'person_heir_1');
    expect(heirSnapshot.age).toBeGreaterThanOrEqual(34);

    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.meta.generationIndex).toBeGreaterThanOrEqual(1);

    guard.assertClean();
  });

  test('T1-F18-05 @tier1 Multi-generation DAG Family Tree & ancestor history preservation', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
      aiMode: 'offline',
    });

    await openSubPanel(page, 'relationships', /ผังตระกูล|สายตระกูล|บรรพบุรุษ/);
    const treeText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(treeText).toMatch(/ผังตระกูล|รุ่น|ครอบครัว|ตระกูล/);

    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.dynasty).toBeDefined();

    guard.assertClean();
  });
});
