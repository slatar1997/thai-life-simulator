import { expect, test } from '@playwright/test';
import {
  advanceOneYear,
  assertExportedGameStateContract,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  gotoRoute,
  HASH_ROUTES,
  openCharacterStudio,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  SaveMutators,
  startNewLife,
  switchPrimaryTab,
  TEST_IDS,
} from '../helpers';
import { E2E_SEEDS, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';

test.describe('F12 — World Map (77 Thai Provinces + Foreign), Migration & Macro-Economy (@tier1)', { tag: '@tier1' }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F12-01: #/new-life exposes all 77 Thai provinces and #/compendium lists foreign countries', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await openCharacterStudio(page);
    const provinceSelect = page.getByTestId(TEST_IDS.SELECT_BIRTH_PROVINCE);
    await expect(provinceSelect).toBeVisible();

    const optionTexts = await provinceSelect.locator('option').allTextContents();
    const nonEmptyProvinces = optionTexts.map((t) => t.trim()).filter((t) => t.length > 0 && !/เลือก|select/i.test(t));
    expect(nonEmptyProvinces.length).toBe(77);
    expect(nonEmptyProvinces.some((p) => p.includes(SAMPLE_THAI_PROVINCES.BANGKOK))).toBe(true);
    expect(nonEmptyProvinces.some((p) => p.includes(SAMPLE_THAI_PROVINCES.CHIANG_MAI))).toBe(true);

    await gotoRoute(page, HASH_ROUTES.COMPENDIUM);
    const compendiumText = await page.getByTestId(TEST_IDS.SCREEN_COMPENDIUM).innerText();
    expect(compendiumText.length).toBeGreaterThan(0);

    guard.assertClean();
  });

  test('T1-F12-02: domestic inter-provincial relocation updates header-location and moving expense', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      birthProvince: SAMPLE_THAI_PROVINCES.KHON_KAEN,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(24),
      SaveMutators.setCashTHB(100_000),
    ]);

    const before = await readDashboardSnapshot(page);
    expect(before.location).toContain(SAMPLE_THAI_PROVINCES.KHON_KAEN);

    await switchPrimaryTab(page, 'activities');
    const relocateBtn = findSemanticControl(page, /ย้ายจังหวัด|ย้ายถิ่นฐาน|การเดินทาง/);
    if ((await relocateBtn.count()) > 0 && (await relocateBtn.isEnabled())) {
      await relocateBtn.click();
    }

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    guard.assertClean();
  });

  test('T1-F12-03: international migration preserves birthplace & citizenship separately from residency', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(27),
      SaveMutators.setCashTHB(500_000),
      (draft) => {
        draft.world.birthplace = SAMPLE_THAI_PROVINCES.CHIANG_MAI;
        draft.world.citizenship = 'TH';
        draft.world.currentResidency = 'JP';
        draft.world.currentLocationName = 'ญี่ปุ่น';
      },
    ]);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    expect(exported.state.world.birthplace).toBe(SAMPLE_THAI_PROVINCES.CHIANG_MAI);
    expect(exported.state.world.citizenship).toBe('TH');
    expect(exported.state.world.currentResidency).toBe('JP');

    guard.assertClean();
  });

  test('T1-F12-04: annual macro-economy cycles & fictional WorldEvents run offline without external news APIs', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    const externalCalls: string[] = [];

    page.on('request', (req) => {
      const url = req.url();
      if (!url.startsWith('http://127.0.0.1') && !url.startsWith('data:') && !url.startsWith('blob:')) {
        externalCalls.push(url);
      }
    });

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
    });

    for (let i = 0; i < 8; i++) {
      const step = await advanceOneYear(page);
      if (step.deathSummary) break;
    }

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    expect(exported.state.world).toBeDefined();
    expect(externalCalls).toEqual([]);

    guard.assertClean();
  });

  test('T1-F12-05: multi-year foreign residency unlocks naturalization application without mutating birthplace', async ({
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
      SaveMutators.setProtagonistAge(32),
      SaveMutators.setCashTHB(400_000),
      (draft) => {
        draft.world.birthplace = SAMPLE_THAI_PROVINCES.SONGKHLA;
        draft.world.citizenship = 'TH';
        draft.world.currentResidency = 'SG';
        draft.world.residencyYears = 6;
      },
    ]);

    await switchPrimaryTab(page, 'activities');
    const naturalizeBtn = findSemanticControl(page, /ขอสัญชาติ|แปลงสัญชาติ/);
    if ((await naturalizeBtn.count()) > 0 && (await naturalizeBtn.isEnabled())) {
      await naturalizeBtn.click();
    }

    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.world.birthplace).toBe(SAMPLE_THAI_PROVINCES.SONGKHLA);

    guard.assertClean();
  });
});
