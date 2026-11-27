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
  gotoRoute,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  runProjectCliScript,
  startNewLife,
} from '../helpers';

test.describe('F19: 330 Occupations, Ranks & Gig Contracts Boundaries @tier2', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F19-01 @tier2 CRITICAL: Cross-profession auto-promotion shortcut (ผู้ช่วยพยาบาล -> แพทย์) is strictly 0%', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(45),
      (draft) => {
        draft.education = { ...draft.education, credentials: [] };
        draft.career = {
          ...draft.career,
          activeContracts: [
            {
              id: 'contract_na_1',
              occupationId: 'C10-16',
              title: 'ผู้ช่วยพยาบาล',
              monthlySalaryTHB: 18_000,
              tenureYears: 20,
              performance: 100,
              status: 'active',
            },
          ],
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /ที่ทำงาน|การทำงาน|Workplace/i);
    const promoteBtn = findSemanticControl(page, /ขอเลื่อนขั้น|เลื่อนตำแหน่ง/);
    if ((await promoteBtn.count()) > 0 && (await promoteBtn.isEnabled())) {
      await promoteBtn.click();
    }

    const exported = await exportCurrentSaveJson(page);
    const careerJson = JSON.stringify(exported.state.career);
    expect(careerJson).not.toContain('C10-01');

    guard.assertClean();
  });

  test('T2-F19-02 @tier2 Underage child/teen blocked from restricted part-time & adult occupations', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [SaveMutators.setProtagonistAge(11)]);

    await openSubPanel(page, 'career-edu', /ประกาศงาน|กระดานงาน|หางาน/);
    const applyBtn = findSemanticControl(page, /สมัครงาน/);
    if ((await applyBtn.count()) > 0) {
      await expect(applyBtn).toBeDisabled();
    }

    const screenText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(screenText).toMatch(/อายุ|ยังไม่ถึงเกณฑ์|นักเรียน/);

    guard.assertClean();
  });

  test('T2-F19-03 @tier2 Unfinished freelance client contract carries over obligation or triggers penalty', async ({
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
      SaveMutators.setRemainingTimePoints(0),
      (draft) => {
        draft.career = {
          ...draft.career,
          freelanceGigs: [
            {
              id: 'gig_web_1',
              type: 'ทำเว็บไซต์',
              status: 'in_progress',
              delivered: false,
              feeTHB: 40_000,
            },
          ],
        };
      },
    ]);

    const beforeSnap = await readDashboardSnapshot(page);
    await advanceOneYear(page);
    const afterSnap = await readDashboardSnapshot(page);

    // Full 40,000 THB fee must NOT be paid for an undelivered gig
    expect(afterSnap.cashTHB).toBeLessThan(beforeSnap.cashTHB + 40_000);

    const exported = await exportCurrentSaveJson(page);
    const careerStr = JSON.stringify(exported.state.career);
    expect(careerStr).toMatch(/gig_web_1|in_progress|overdue|cancelled|penalty|ทำเว็บไซต์/);

    guard.assertClean();
  });

  test('T2-F19-04 @tier2 Zero draft or retired occupations/ranks leak into live Job Board or Compendium active count', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await gotoRoute(page, HASH_ROUTES.COMPENDIUM);
    const compendiumText = await page.getByTestId(TEST_IDS.SCREEN_COMPENDIUM).innerText();
    expect(compendiumText).toMatch(/330/);
    expect(compendiumText).not.toMatch(/status:\s*draft|status:\s*retired/i);

    const gateResult = await runProjectCliScript('verify:gate');
    expect(gateResult.exitCode).toBe(0);

    guard.assertClean();
  });

  test('T2-F19-05 @tier2 Freelance restricted accounting requires matching qualification', async ({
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
        draft.education = { ...draft.education, credentials: [] };
      },
    ]);

    await openSubPanel(page, 'career-edu', /งานฟรีแลนซ์|ฟรีแลนซ์|Freelance/i);
    const auditBtn = findSemanticControl(page, /ทำบัญชีตามสิทธิ|สอบบัญชี/);
    await expect(auditBtn).toBeVisible();
    await expect(auditBtn).toBeDisabled();

    guard.assertClean();
  });
});
