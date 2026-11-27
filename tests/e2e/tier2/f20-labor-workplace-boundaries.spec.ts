import { expect, test } from '@playwright/test';
import { E2E_SEEDS } from '../fixtures/seed-catalog';
import {
  HASH_ROUTES,
  SaveMutators,
  TEST_IDS,
  advanceOneYear,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  reloadPreservingSubpath,
  startNewLife,
  switchPrimaryTab,
} from '../helpers';

test.describe('F20: Labor Market, Screening, Pro-Rata Pay & Workplace Boundaries @tier2', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F20-01 @tier2 CRITICAL: Hard career gate 0% bypass when missing degree, license, or work permit', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(25),
      SaveMutators.setProtagonistStats({ smarts: 100, looks: 100 }),
      (draft) => {
        draft.education = { ...draft.education, credentials: [] };
      },
    ]);

    await openSubPanel(page, 'career-edu', /ประกาศงาน|กระดานงาน|หางาน/);
    const engVacancy = findSemanticControl(page, /C07-01|วิศวกรโยธา/);
    if ((await engVacancy.count()) > 0) {
      await engVacancy.click();
      const applyEngBtn = findSemanticControl(page, /สมัครงาน/);
      if ((await applyEngBtn.count()) > 0) {
        await expect(applyEngBtn).toBeDisabled();
      }
    }

    guard.assertClean();
  });

  test('T2-F20-02 @tier2 CRITICAL: No free unlimited Job Board refresh spam', async ({ page }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [SaveMutators.setProtagonistAge(24)]);

    await openSubPanel(page, 'career-edu', /ประกาศงาน|กระดานงาน|หางาน/);
    const firstBoardText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();

    await switchPrimaryTab(page, 'life');
    await openSubPanel(page, 'career-edu', /ประกาศงาน|กระดานงาน|หางาน/);
    const secondBoardText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();

    expect(secondBoardText).toBe(firstBoardText);

    await reloadPreservingSubpath(page, HASH_ROUTES.PLAY);
    await openSubPanel(page, 'career-edu', /ประกาศงาน|กระดานงาน|หางาน/);
    const afterReloadText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(afterReloadText).toBe(firstBoardText);

    guard.assertClean();
  });

  test('T2-F20-03 @tier2 Switching full-time jobs 3 times in one year never pays multiple full-year salaries', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(28),
      SaveMutators.setCashTHB(0),
      (draft) => {
        draft.career = {
          ...draft.career,
          activeContracts: [
            {
              id: 'job_c',
              occupationId: 'C01-01',
              title: 'งานที่ 3',
              monthlySalaryTHB: 30_000,
              startSubMonth: 9,
              status: 'active',
            },
          ],
          pastContracts: [
            { id: 'job_a', monthlySalaryTHB: 30_000, startSubMonth: 1, endSubMonth: 4 },
            { id: 'job_b', monthlySalaryTHB: 30_000, startSubMonth: 5, endSubMonth: 8 },
          ],
        };
      },
    ]);

    await advanceOneYear(page);
    const snap = await readDashboardSnapshot(page);
    // Should never pay 3 * 360,000 = 1,080,000
    expect(snap.cashTHB).toBeLessThan(500_000);

    guard.assertClean();
  });

  test('T2-F20-04 @tier2 100/100 Annual Performance does NOT guarantee promotion when employer has 0 open senior slots', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(30),
      (draft) => {
        draft.career = {
          ...draft.career,
          activeContracts: [
            {
              id: 'contract_no_slot',
              occupationId: 'C03-04',
              title: 'เจ้าหน้าที่ HR',
              monthlySalaryTHB: 25_000,
              performance: 100,
              openSeniorSlots: 0,
              status: 'active',
            },
          ],
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /ที่ทำงาน|การทำงาน|Workplace/i);
    const promoteBtn = findSemanticControl(page, /ขอเลื่อนขั้น/);
    await expect(promoteBtn).toBeVisible();
    if (await promoteBtn.isEnabled()) {
      await promoteBtn.click();
      const wpText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
      expect(wpText).toMatch(/ไม่มีอัตราว่าง|งบประมาณ|ไม่ผ่าน|ปฏิเสธ/);
    } else {
      await expect(promoteBtn).toBeDisabled();
    }

    guard.assertClean();
  });

  test('T2-F20-05 @tier2 Side-job time overflow & conflict-of-interest rule blocks incompatible secondary contract', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(33),
      (draft) => {
        draft.career = {
          ...draft.career,
          activeContracts: [
            {
              id: 'contract_judge_1',
              occupationId: 'C13-04',
              title: 'ผู้พิพากษา',
              monthlySalaryTHB: 75_000,
              exclusive: true,
              status: 'active',
            },
          ],
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /งานพาร์ตไทม์|งานฟรีแลนซ์|ประกาศงาน/);
    const secondaryBtn = findSemanticControl(page, /รับงาน|สมัครงาน|พาร์ตไทม์/);
    await expect(secondaryBtn).toBeVisible();
    if (await secondaryBtn.isEnabled()) {
      await secondaryBtn.click();
      const conflictText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
      expect(conflictText).toMatch(/ผลประโยชน์ทับซ้อน|เวลาไม่พอ|ไม่สามารถรับงานซ้อน/);
    } else {
      await expect(secondaryBtn).toBeDisabled();
    }

    const exported = await exportCurrentSaveJson(page);
    const activeContracts = (exported.state.career.activeContracts as Array<Record<string, unknown>>) ?? [];
    expect(activeContracts.length).toBe(1);
    expect(activeContracts[0]?.occupationId).toBe('C13-04');

    guard.assertClean();
  });

  test('T2-F20-06 @tier2 Interview RNG persistence — reloading browser after rejection cannot reroll into job offer', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(25),
      (draft) => {
        draft.career = {
          ...draft.career,
          applications: [
            {
              id: 'app_rejected_1',
              vacancyId: 'vac_1',
              occupationId: 'C06-05',
              status: 'rejected',
              interviewRolled: true,
            },
          ],
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /ใบสมัคร|ประกาศงาน|หางาน/);
    const beforeReload = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();

    await reloadPreservingSubpath(page, HASH_ROUTES.PLAY);
    await openSubPanel(page, 'career-edu', /ใบสมัคร|ประกาศงาน|หางาน/);
    const afterReload = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();

    expect(afterReload).toBe(beforeReload);

    guard.assertClean();
  });
});
