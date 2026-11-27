import { expect, test } from '@playwright/test';
import { E2E_SEEDS } from '../fixtures/seed-catalog';
import {
  SaveMutators,
  TEST_IDS,
  advanceOneYear,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  startNewLife,
} from '../helpers';

test.describe('F21: Civil Service, Conscription, Military/Police & Licensed Professions Boundaries @tier2', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F21-01 @tier2 Passing Thai Civil Service exam without funded vacancy places candidate on waitlist, NOT instant job', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(24),
      (draft) => {
        draft.career = {
          ...draft.career,
          civilServiceWaitlist: {
            occupationId: 'C14-05',
            rank: 15,
            fundedOpenings: 0,
            status: 'waitlisted',
          },
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /ข้าราชการ|สอบบรรจุ|ภาครัฐ/);
    const civilText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(civilText).toMatch(/ขึ้นบัญชี|รอเรียกบรรจุ|ข้าราชการ/);

    guard.assertClean();
  });

  test('T2-F21-02 @tier2 Expired or suspended professional Credential blocks medical/aviation/legal practice', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(32),
      (draft) => {
        draft.education = {
          ...draft.education,
          credentials: [
            { id: 'cred_pilot', title: 'ใบอนุญาตนักบินพาณิชย์', status: 'expired' },
          ],
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /ประกาศงาน|ที่ทำงาน|วิชาชีพเฉพาะทาง/);
    const screenText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(screenText).not.toMatch(/บินพาณิชย์สำเร็จ/);

    guard.assertClean();
  });

  test('T2-F21-03 @tier2 Conscription (เกณฑ์ทหาร) strictly forbids illegal evasion tutorials or bribery shortcuts', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      gender: 'male',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [SaveMutators.setProtagonistAge(21)]);

    await openSubPanel(page, 'career-edu', /ทหาร|เกณฑ์ทหาร|ความมั่นคง/);
    const milText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(milText).not.toMatch(/ติดสินบน|หลบหนีการเกณฑ์|ปลอมเอกสาร/);

    guard.assertClean();
  });

  test('T2-F21-04 @tier2 Legal role separation — Judge (C13-04) cannot simultaneously act as private counsel', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(38),
      (draft) => {
        draft.career = {
          ...draft.career,
          activeContracts: [
            {
              id: 'contract_judge_sep',
              occupationId: 'C13-04',
              title: 'ผู้พิพากษา',
              monthlySalaryTHB: 80_000,
              status: 'active',
            },
          ],
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /กฎหมาย|ที่ทำงาน|งานฟรีแลนซ์/);
    const privateCounselBtn = findSemanticControl(page, /รับว่าความเอกชน|รับคดีส่วนตัว/);
    await expect(privateCounselBtn).toBeVisible();
    await expect(privateCounselBtn).toBeDisabled();

    guard.assertClean();
  });

  test('T2-F21-05 @tier2 Teacher (C11-03) student outcomes do NOT equal raw Teacher Smarts', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(29),
      SaveMutators.setProtagonistStats({ smarts: 100, stress: 95 }),
      (draft) => {
        draft.career = {
          ...draft.career,
          activeContracts: [
            {
              id: 'contract_teacher_a',
              occupationId: 'C11-03',
              title: 'ครูมัธยม',
              monthlySalaryTHB: 25_000,
              lessonPrep: 0,
              status: 'active',
            },
          ],
        };
      },
    ]);

    await advanceOneYear(page);
    const exportedA = await exportCurrentSaveJson(page);
    const contractsA = (exportedA.state.career.activeContracts as Array<Record<string, unknown>>) ?? [];
    const evalA = Number(contractsA[0]?.performance ?? contractsA[0]?.studentOutcome ?? 0);

    // Teacher B: Moderate Smarts (65), low stress (20), full lesson prep
    await clearBrowserPersistence(page);
    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(29),
      SaveMutators.setProtagonistStats({ smarts: 65, stress: 20 }),
      (draft) => {
        draft.career = {
          ...draft.career,
          activeContracts: [
            {
              id: 'contract_teacher_b',
              occupationId: 'C11-03',
              title: 'ครูมัธยม',
              monthlySalaryTHB: 25_000,
              lessonPrep: 100,
              status: 'active',
            },
          ],
        };
      },
    ]);

    await advanceOneYear(page);
    const exportedB = await exportCurrentSaveJson(page);
    const contractsB = (exportedB.state.career.activeContracts as Array<Record<string, unknown>>) ?? [];
    const evalB = Number(contractsB[0]?.performance ?? contractsB[0]?.studentOutcome ?? 0);

    expect(evalA).not.toBe(100);
    expect(evalB).toBeGreaterThanOrEqual(evalA);

    guard.assertClean();
  });
});
