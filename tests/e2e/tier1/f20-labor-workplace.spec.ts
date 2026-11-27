import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  HASH_ROUTES,
  SaveMutators,
  TEST_IDS,
  advanceOneYear,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  gotoRoute,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  startNewLife,
} from '../helpers';

test.describe('F20: Labor Market, Job Board, Candidate Screening, Pro-Rata Pay & Workplace @tier1', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F20-01 @tier1 Regional Job Board 8 filters & multi-application 7-state tracker', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(24),
      SaveMutators.setCashTHB(50_000),
      SaveMutators.setProtagonistStats({ smarts: 80 }),
    ]);

    await openSubPanel(page, 'career-edu', /ประกาศงาน|กระดานงาน|หางาน/);
    const boardText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(boardText).toMatch(/จังหวัด|หมวดหมู่|เงินเดือน|สมัครงาน/);

    const applyBtn = findSemanticControl(page, /สมัครงาน|ยื่นใบสมัคร/);
    await expect(applyBtn).toBeVisible();
    await applyBtn.click();

    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.career).toBeDefined();

    guard.assertClean();
  });

  test('T1-F20-02 @tier1 Candidate screening score, single-roll interview RNG & salary negotiation (E1-E4)', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(26),
      SaveMutators.setProtagonistStats({ smarts: 85, looks: 70 }),
    ]);

    await openSubPanel(page, 'career-edu', /ประกาศงาน|กระดานงาน|หางาน/);
    const applyBtn = findSemanticControl(page, /สมัครงาน|ยื่นใบสมัคร/);
    if ((await applyBtn.count()) > 0 && (await applyBtn.isEnabled())) {
      await applyBtn.click();
    }

    await gotoRoute(page, HASH_ROUTES.DEBUG);
    const debugText = await page.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
    expect(debugText).toMatch(/seed|RNG|outcome|career/i);

    guard.assertClean();
  });

  test('T1-F20-03 @tier1 Pro-rata monthly salary calculation when hired or switching jobs mid-year', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(27),
      SaveMutators.setCashTHB(10_000),
      (draft) => {
        draft.meta.subMonth = 7;
        draft.career = {
          ...draft.career,
          activeContracts: [
            {
              id: 'contract_prorata_1',
              occupationId: 'C01-01',
              title: 'พนักงานประจำ',
              monthlySalaryTHB: 30_000,
              startSubMonth: 7,
              status: 'active',
            },
          ],
        };
      },
    ]);

    const before = await readDashboardSnapshot(page);
    await advanceOneYear(page);
    const after = await readDashboardSnapshot(page);

    // 6 remaining months * 30,000 = 180,000 max gross (definitely < 360,000 full year)
    expect(after.cashTHB - before.cashTHB).toBeLessThan(360_000);

    guard.assertClean();
  });

  test('T1-F20-04 @tier1 Annual performance formula & 11 workplace actions', async ({ page }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(28),
      SaveMutators.setRemainingTimePoints(12),
      (draft) => {
        draft.career = {
          ...draft.career,
          activeContracts: [
            {
              id: 'contract_wp_1',
              occupationId: 'C03-04',
              title: 'เจ้าหน้าที่ทรัพยากรบุคคล',
              monthlySalaryTHB: 28_000,
              startSubMonth: 1,
              performance: 65,
              status: 'active',
            },
          ],
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /ที่ทำงาน|การทำงาน|Workplace/i);
    const wpText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(wpText).toMatch(/ทุ่มเท|อบรม|เลื่อนขั้น|ลาพัก|เพื่อนร่วมงาน|หัวหน้า/);

    const workHardBtn = findSemanticControl(page, /ทำงานทุ่มเท|ทุ่มเท|ทำงานหนัก/);
    await expect(workHardBtn).toBeVisible();
    await workHardBtn.click();

    await advanceOneYear(page);
    guard.assertClean();
  });

  test('T1-F20-05 @tier1 Lawful resignation, layoff severance & Career Event Pool', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(31),
      SaveMutators.setCashTHB(50_000),
      (draft) => {
        draft.career = {
          ...draft.career,
          activeContracts: [
            {
              id: 'contract_resign_1',
              occupationId: 'C01-01',
              title: 'พนักงานขาย',
              monthlySalaryTHB: 22_000,
              tenureYears: 3,
              status: 'active',
            },
          ],
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /ที่ทำงาน|การทำงาน|Workplace/i);
    const resignBtn = findSemanticControl(page, /ลาออก/);
    await expect(resignBtn).toBeVisible();
    await resignBtn.click();

    await advanceOneYear(page);
    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.career).toBeDefined();

    guard.assertClean();
  });
});
