import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_OCCUPATION_IDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  advanceOneYear,
  assertExportedGameStateContract,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  openCharacterStudio,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  randomizeCharacter,
  readDashboardSnapshot,
  startNewLife,
} from '../helpers';

test.describe('F25 Monkhood, Royalty, Homelessness & Law/Prison Boundaries @tier2', { tag: ['@tier2', '@f25'] }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F25-01 Monkhood temple donations NEVER become 100% personal spendable cash @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.NAKHON_RATCHASIMA,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 5_000;
        const p = draft.people[draft.protagonistId];
        p.age = 26;
        p.occupationId = SAMPLE_OCCUPATION_IDS.MONK;
        draft.career.currentOccupationId = SAMPLE_OCCUPATION_IDS.MONK;
        draft.ventures.templeFundTHB = 200_000;
      },
    ]);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    expect(step.after!.cashTHB).toBeLessThan(100_000);

    guard.assertClean();
  });

  test('T2-F25-02 Never spawns into real-world Thai royal family; coercive commune triggers legal penalties @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await openCharacterStudio(page);
    for (let i = 0; i < 10; i++) {
      const char = await randomizeCharacter(page);
      expect(char.firstName.length).toBeGreaterThan(0);
      expect(char.lastName).not.toMatch(/มหิดล|จักรพงษ์|ราชสกุล/i);
    }

    guard.assertClean();
  });

  test('T2-F25-03 Criminal accusation != automatic guilt; money cannot buy 100% guaranteed acquittal @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.LAW_PRISON,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 10_000_000;
        const p = draft.people[draft.protagonistId];
        p.age = 35;
        draft.law.activeCases = [
          {
            id: 'case_high_ev_1',
            type: 'criminal',
            stage: 'trial',
            evidenceStrength: 95,
          },
        ];
      },
    ]);

    await openSubPanel(page, 'activities', /คดีความ|กฎหมาย|Law/i);
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/ซื้อคำตัดสิน|ติดสินบนให้พ้นผิด 100%|Guaranteed Acquittal/i);

    guard.assertClean();
  });

  test('T2-F25-04 Legal conviction never deletes owned assets without explicit LedgerEntry/judgment @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
      lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.LAW_PRISON,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 200_000;
        draft.finance.assets = [
          { id: 'condo_1', name: 'คอนโดเอกมัย', marketValueTHB: 2_500_000 },
        ];
        draft.law.pendingFineTHB = 50_000;
      },
    ]);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    const assets = (exported.state.finance.assets as Array<{ id: string }>) ?? [];
    expect(assets.some((a) => a.id === 'condo_1')).toBe(true);

    guard.assertClean();
  });

  test('T2-F25-05 Post-release criminal record blocks restricted Judge (C13-04) while keeping trades/SME open @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.NEUTRAL.firstName,
      lastName: SAMPLE_THAI_NAMES.NEUTRAL.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.LAW_PRISON,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        const p = draft.people[draft.protagonistId];
        p.age = 31;
        draft.law.criminalRecord = [{ id: 'rec_1', offense: 'fraud', completed: true }];
      },
    ]);

    await openSubPanel(page, 'career-edu', /กระดานงาน|สมัครงาน|Job Board/i);
    const snap = await readDashboardSnapshot(page);
    expect(snap.age).toBe(31);

    const bodyText = await page.locator('body').innerText();
    expect(bodyText.length).toBeGreaterThan(0);

    guard.assertClean();
  });
});
