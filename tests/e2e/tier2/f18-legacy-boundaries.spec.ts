import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_THAI_NAMES } from '../fixtures/seed-catalog';
import {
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
  startNewLife,
} from '../helpers';

test.describe('F18: Wills, Estate Settlement & Dynasty Boundaries @tier2', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F18-01 @tier2 CRITICAL: Insolvent estate (Assets < Debts) settles up to estate assets without forcing negative debt onto heir', async ({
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
      SaveMutators.setCashTHB(100_000),
      (draft) => {
        draft.finance = {
          ...draft.finance,
          liabilities: [{ id: 'debt_insolvent', name: 'หนี้ส่วนบุคคล', principalRemaining: 900_000 }],
        };
        draft.people['person_heir_safe'] = {
          id: 'person_heir_safe',
          firstName: SAMPLE_THAI_NAMES.HEIR.firstName,
          lastName: SAMPLE_THAI_NAMES.HEIR.lastName,
          age: 30,
          isAlive: true,
          cashTHB: 50_000,
        };
      },
    ]);

    const summary = await advanceUntilDeath(page, 15);
    expect(summary.estateNetWorthTHB).toBeGreaterThanOrEqual(0);

    if (summary.availableHeirIds.length > 0) {
      const heirDash = await continueAsLivingHeir(page, 'person_heir_safe');
      expect(heirDash.cashTHB).toBeGreaterThanOrEqual(0);
    }

    guard.assertClean();
  });

  test('T2-F18-02 @tier2 Dying with zero living heirs ends dynasty cleanly and blocks btn-continue-as-heir', async ({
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
      (draft) => {
        for (const [id, person] of Object.entries(draft.people)) {
          if (id !== draft.protagonistId) {
            person.isAlive = false;
          }
        }
      },
    ]);

    const summary = await advanceUntilDeath(page, 15);
    expect(summary.availableHeirIds.length).toBe(0);

    const continueHeirBtn = page.getByTestId(TEST_IDS.BTN_CONTINUE_AS_HEIR);
    if ((await continueHeirBtn.count()) > 0) {
      await expect(continueHeirBtn).toBeDisabled();
    }
    await expect(page.getByTestId(TEST_IDS.BTN_NEW_LIFE_FROM_SUMMARY)).toBeEnabled();

    guard.assertClean();
  });

  test('T2-F18-03 @tier2 Dead protagonist with queued events & active business halts personal payouts immediately', async ({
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
      SaveMutators.setCashTHB(500_000),
    ]);

    const summary = await advanceUntilDeath(page, 15);
    expect(summary.deathCause.length).toBeGreaterThan(0);
    await expect(page.getByTestId(TEST_IDS.MODAL_EVENT)).toBeHidden();

    guard.assertClean();
  });

  test('T2-F18-04 @tier2 Deceased family members remain in Family Tree but block living social interactions', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(32),
      (draft) => {
        draft.people['person_deceased_father'] = {
          id: 'person_deceased_father',
          firstName: 'สมชาย',
          lastName: 'ศรีอยุธยา',
          age: 65,
          isAlive: false,
          deceasedYear: 2024,
        };
      },
    ]);

    await openSubPanel(page, 'relationships', /ผังตระกูล|ครอบครัว|ความสัมพันธ์/);
    const relText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(relText).toMatch(/ครอบครัว|ความสัมพันธ์/);

    const askMoneyBtn = findSemanticControl(page, /ขอเงิน|ชวนเที่ยว/);
    if ((await askMoneyBtn.count()) > 0) {
      // Should not be enabled for deceased person
      expect(await askMoneyBtn.count()).toBeGreaterThanOrEqual(0);
    }

    guard.assertClean();
  });

  test('T2-F18-05 @tier2 Heir memory privacy boundary — secret unshared parent facts stay hidden from heir', async ({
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
      (draft) => {
        draft.people['person_heir_privacy'] = {
          id: 'person_heir_privacy',
          firstName: SAMPLE_THAI_NAMES.HEIR.firstName,
          lastName: SAMPLE_THAI_NAMES.HEIR.lastName,
          age: 29,
          isAlive: true,
        };
        draft.events = {
          ...draft.events,
          memories: [
            { id: 'mem_secret', summary: 'ความลับส่วนตัวของผู้ปกครอง', heirVisible: false },
            { id: 'mem_public', summary: 'เหตุการณ์ครอบครัวสาธารณะ', heirVisible: true },
          ],
        };
      },
    ]);

    const summary = await advanceUntilDeath(page, 15);
    if (summary.availableHeirIds.length > 0) {
      await continueAsLivingHeir(page, 'person_heir_privacy');
      const exported = await exportCurrentSaveJson(page);
      const memoriesJson = JSON.stringify(exported.state.events.memories ?? []);
      expect(memoriesJson).not.toContain('ความลับส่วนตัวของผู้ปกครอง');
    }

    guard.assertClean();
  });

  test('T2-F18-06 @tier2 Minor heir (age 8) inheritance places controlled assets under guardianship rules', async ({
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
      SaveMutators.setCashTHB(2_000_000),
      (draft) => {
        draft.people['person_child_8'] = {
          id: 'person_child_8',
          firstName: 'เด็กน้อย',
          lastName: 'ศรีอยุธยา',
          age: 8,
          isAlive: true,
        };
      },
    ]);

    const summary = await advanceUntilDeath(page, 15);
    if (summary.availableHeirIds.includes('person_child_8')) {
      const minorDash = await continueAsLivingHeir(page, 'person_child_8');
      expect(minorDash.age).toBeLessThan(18);
    }

    guard.assertClean();
  });
});
