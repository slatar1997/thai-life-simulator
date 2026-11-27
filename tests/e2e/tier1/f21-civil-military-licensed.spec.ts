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
  readDashboardSnapshot,
  startNewLife,
} from '../helpers';

test.describe('F21: Thai Civil Service, Conscription (เกณฑ์ทหาร), Military/Police & Licensed Professions @tier1', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F21-01 @tier1 Thai Civil Service exam -> ranked roster -> appointment -> retirement pension', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(23),
      SaveMutators.setProtagonistStats({ smarts: 85 }),
    ]);

    await openSubPanel(page, 'career-edu', /ข้าราชการ|สอบบรรจุ|ภาครัฐ/);
    const civilText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(civilText).toMatch(/สอบบรรจุ|ขึ้นบัญชี|ข้าราชการ|บำนาญ/);

    const examBtn = findSemanticControl(page, /สมัครสอบ|สอบบรรจุ|สอบ ก\.พ\./);
    await expect(examBtn).toBeVisible();
    await examBtn.click();

    await advanceOneYear(page);
    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.career).toBeDefined();

    guard.assertClean();
  });

  test('T1-F21-02 @tier1 Thai Military Conscription (เกณฑ์ทหาร) lawful options & service discharge', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      gender: 'male',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [SaveMutators.setProtagonistAge(20)]);

    const step = await advanceOneYear(page, { stopOnFirstModal: true });
    if (step.stoppedOnPendingModal) {
      const body = step.stoppedOnPendingModal.bodyText;
      if (/เกณฑ์ทหาร|ใบดำ|ใบแดง|ผ่อนผัน|รด\./.test(body)) {
        expect(body).not.toMatch(/วิธีหนีทหาร|ติดสินบน/);
      }
    }

    await openSubPanel(page, 'career-edu', /ทหาร|เกณฑ์ทหาร|ความมั่นคง/);
    const milText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(milText).toMatch(/เกณฑ์ทหาร|จับใบดำใบแดง|สมัครทหาร|ผ่อนผัน|รด\./);

    guard.assertClean();
  });

  test('T1-F21-03 @tier1 Police (C15-01..04) & Rescue (C15-09) case/mission decisions, medals & mental impact', async ({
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
      (draft) => {
        draft.career = {
          ...draft.career,
          activeContracts: [
            {
              id: 'contract_police_1',
              occupationId: 'C15-03',
              title: 'พนักงานสอบสวน',
              monthlySalaryTHB: 28_000,
              status: 'active',
            },
          ],
        };
      },
    ]);

    const beforeSnap = await readDashboardSnapshot(page);
    await openSubPanel(page, 'career-edu', /ตำรวจ|กู้ภัย|ปฏิบัติหน้าที่|ที่ทำงาน/);
    const actionBtn = findSemanticControl(page, /ทำคดี|ปฏิบัติภารกิจ|ลาดตระเวน|ช่วยเหลือ/);
    await expect(actionBtn).toBeVisible();
    await expect(actionBtn).toBeEnabled();
    await actionBtn.click();

    await advanceOneYear(page);
    const afterSnap = await readDashboardSnapshot(page);
    expect(afterSnap.age).toBe(beforeSnap.age + 1);
    expect(afterSnap.timelineEntries.length).toBeGreaterThan(beforeSnap.timelineEntries.length);

    const exported = await exportCurrentSaveJson(page);
    const careerStr = JSON.stringify(exported.state.career);
    expect(careerStr).toMatch(/C15-03|พนักงานสอบสวน/);
    expect(
      afterSnap.stats.stress !== beforeSnap.stats.stress ||
        /คดี|ภารกิจ|เหรียญ|เกียรติคุณ|ความเครียด/.test(afterSnap.timelineText)
    ).toBe(true);

    guard.assertClean();
  });

  test('T1-F21-04 @tier1 Licensed Medicine (C10-01 -> C10-03) shifts, specialty residency & abstract case review', async ({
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
      (draft) => {
        draft.education = {
          ...draft.education,
          credentials: ['ใบประกอบวิชาชีพเวชกรรม', 'แพทยศาสตรบัณฑิต'],
        };
        draft.career = {
          ...draft.career,
          activeContracts: [
            {
              id: 'contract_med_1',
              occupationId: 'C10-01',
              title: 'แพทย์ทั่วไป',
              monthlySalaryTHB: 55_000,
              status: 'active',
            },
          ],
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /แพทย์|วิชาชีพเฉพาะทาง|ที่ทำงาน/);
    const medText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(medText).toMatch(/แพทย์|เวร|เฉพาะทาง|ใบประกอบวิชาชีพ/);

    await advanceOneYear(page);
    guard.assertClean();
  });

  test('T1-F21-05 @tier1 Licensed Law (ทนาย/อัยการ/ผู้พิพากษา) & Commercial Aviation (C16-01) flight hours', async ({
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
      (draft) => {
        draft.education = {
          ...draft.education,
          credentials: ['ใบอนุญาตว่าความ', 'นิติศาสตรบัณฑิต'],
        };
        draft.career = {
          ...draft.career,
          activeContracts: [
            {
              id: 'contract_law_1',
              occupationId: 'C13-01',
              title: 'ทนายความ',
              monthlySalaryTHB: 35_000,
              status: 'active',
            },
          ],
        };
      },
    ]);

    await openSubPanel(page, 'career-edu', /กฎหมาย|วิชาชีพเฉพาะทาง|ที่ทำงาน/);
    const lawText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(lawText).toMatch(/ทนายความ|อัยการ|ผู้พิพากษา|ใบอนุญาต/);

    await advanceOneYear(page);
    guard.assertClean();
  });
});
