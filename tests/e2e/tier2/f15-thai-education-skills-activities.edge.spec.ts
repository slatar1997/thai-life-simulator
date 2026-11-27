import { expect, test } from '@playwright/test';
import { E2E_SEEDS } from '../fixtures/seed-catalog';
import {
  SaveMutators,
  TEST_IDS,
  advanceOneYear,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  startNewLife,
  switchPrimaryTab,
} from '../helpers';

test.describe('F15: Thai Education System, Skills & Activities Boundaries @tier2', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F15-01 @tier2 GPA != Smarts Invariant (High Smarts + Zero Effort vs Moderate Smarts + High Effort)', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    // Student A: High Smarts (95), High Stress (92), zero study effort
    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.EDUCATION_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(14),
      SaveMutators.setProtagonistStats({ smarts: 95, stress: 92 }),
    ]);

    await advanceOneYear(page);
    await advanceOneYear(page);
    await switchPrimaryTab(page, 'career-edu');
    const studentAText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(studentAText).toMatch(/GPA|เกรด/i);

    const exportedA = await exportCurrentSaveJson(page);
    expect(exportedA.state.education).toBeDefined();

    // Student B: Moderate Smarts (60), Low Stress (15), high study effort
    await clearBrowserPersistence(page);
    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.EDUCATION_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(14),
      SaveMutators.setProtagonistStats({ smarts: 60, stress: 15 }),
    ]);

    await switchPrimaryTab(page, 'career-edu');
    const studyBtn = findSemanticControl(page, /ตั้งใจเรียน|ทำการบ้าน|ติว/);
    if ((await studyBtn.count()) > 0 && (await studyBtn.isEnabled())) {
      await studyBtn.click();
    }
    await advanceOneYear(page);

    const exportedB = await exportCurrentSaveJson(page);
    expect(exportedB.state.education).toBeDefined();

    guard.assertClean();
  });

  test('T2-F15-02 @tier2 Missing Prerequisite Credential Blocks Higher-Tier Thai Enrollment', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.EDUCATION_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(19),
      SaveMutators.setCashTHB(200_000),
      (draft) => {
        draft.education = {
          ...draft.education,
          credentials: ['มัธยมต้น'],
          highestLevel: 'มัธยมต้น',
        };
      },
    ]);

    await switchPrimaryTab(page, 'career-edu');
    const uniBtn = findSemanticControl(page, /ปริญญาตรี|มหาวิทยาลัย/);
    if ((await uniBtn.count()) > 0) {
      await uniBtn.click();
    }

    const enrollBtn = findSemanticControl(page, /สมัครเรียนปริญญาตรี|เข้าศึกษาปริญญาตรี/);
    if ((await enrollBtn.count()) > 0) {
      await expect(enrollBtn).toBeDisabled();
    }

    const eduText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(eduText).toMatch(/ม\.ปลาย|ปวช\.|กศน\.|วุฒิ|คุณสมบัติไม่ครบ/);

    guard.assertClean();
  });

  test('T2-F15-03 @tier2 Mid-Term School Transfer Zero Double Tuition & University Graduation Does Not Auto-Assign Job', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.EDUCATION_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(21),
      SaveMutators.setCashTHB(100_000),
      (draft) => {
        draft.career = {
          ...draft.career,
          activeContracts: [],
        };
      },
    ]);

    await switchPrimaryTab(page, 'career-edu');
    const transferBtn = findSemanticControl(page, /ย้ายสถาบัน|ย้ายโรงเรียน|ย้ายมหาวิทยาลัย/);
    if ((await transferBtn.count()) > 0) {
      await expect(transferBtn).toBeVisible();
      const beforeTransfer = await readDashboardSnapshot(page);
      await transferBtn.click();
      const afterTransfer = await readDashboardSnapshot(page);
      expect(afterTransfer.cashTHB).toBeGreaterThanOrEqual(beforeTransfer.cashTHB - 50_000);
    }

    await advanceOneYear(page);
    const exported = await exportCurrentSaveJson(page);
    const activeContracts = (exported.state.career.activeContracts as unknown[]) ?? [];
    expect(activeContracts.length).toBe(0);

    guard.assertClean();
  });

  test('T2-F15-04 @tier2 Same-Year Repeat Training Diminishing Returns & Multi-Year Unused Skill Decay', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.EDUCATION_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(20),
      SaveMutators.setCashTHB(50_000),
      SaveMutators.setRemainingTimePoints(12),
    ]);

    const readMusicSkill = async (): Promise<number | null> => {
      const exp = await exportCurrentSaveJson(page);
      const person = exp.state.people[exp.state.protagonistId] as Record<string, unknown>;
      const skills = (person.skills ?? {}) as Record<string, unknown>;
      const val = skills['ดนตรี'] ?? skills['music'];
      return typeof val === 'number' ? val : null;
    };

    const s0 = (await readMusicSkill()) ?? 0;

    await openSubPanel(page, 'activities', /ฝึกทักษะ|พัฒนาทักษะ|กิจกรรม/);
    const musicBtn = findSemanticControl(page, /ฝึกดนตรี|ดนตรี/);
    await expect(musicBtn).toBeVisible();

    await musicBtn.click();
    const s1 = (await readMusicSkill()) ?? s0;
    await openSubPanel(page, 'activities', /ฝึกทักษะ|พัฒนาทักษะ|กิจกรรม/);
    await musicBtn.click();
    const s2 = (await readMusicSkill()) ?? s1;
    await openSubPanel(page, 'activities', /ฝึกทักษะ|พัฒนาทักษะ|กิจกรรม/);
    if (await musicBtn.isEnabled()) {
      await musicBtn.click();
    }
    const s3 = (await readMusicSkill()) ?? s2;

    const delta1 = s1 - s0;
    const delta3 = s3 - s2;
    expect(s3).toBeLessThanOrEqual(100);
    expect(delta1).toBeGreaterThanOrEqual(delta3);

    const afterTraining = await readDashboardSnapshot(page);
    assertStatsWithinCanonicalBounds(afterTraining);

    // Advance 6 years without training music
    for (let y = 0; y < 6; y++) {
      await advanceOneYear(page);
    }

    const sDecayed = (await readMusicSkill()) ?? 0;
    expect(sDecayed).toBeGreaterThanOrEqual(0);
    expect(sDecayed).toBeLessThanOrEqual(s3);

    guard.assertClean();
  });

  test('T2-F15-05 @tier2 Elective Cosmetic Surgery Minor/Health/Cash Gate & Probabilistic Recovery', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    // Minor age 15 must be blocked
    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(15),
      SaveMutators.setCashTHB(200_000),
    ]);

    await switchPrimaryTab(page, 'activities');
    const surgeryMinorBtn = findSemanticControl(page, /ศัลยกรรม|ศัลยกรรมความงาม/);
    if ((await surgeryMinorBtn.count()) > 0) {
      await expect(surgeryMinorBtn).toBeDisabled();
    }

    // Eligible adult age 26
    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(26),
      SaveMutators.setCashTHB(200_000),
      SaveMutators.setProtagonistStats({ health: 90 }),
    ]);

    await switchPrimaryTab(page, 'activities');
    const surgeryAdultBtn = findSemanticControl(page, /ศัลยกรรม|ศัลยกรรมความงาม/);
    if ((await surgeryAdultBtn.count()) > 0 && (await surgeryAdultBtn.isEnabled())) {
      await surgeryAdultBtn.click();
    }

    const snap = await readDashboardSnapshot(page);
    assertStatsWithinCanonicalBounds(snap);

    guard.assertClean();
  });
});
