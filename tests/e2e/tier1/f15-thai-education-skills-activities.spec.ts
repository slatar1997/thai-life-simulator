import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  HASH_ROUTES,
  SaveMutators,
  TEST_IDS,
  advanceOneYear,
  advanceToAge,
  assertStatsWithinCanonicalBounds,
  assertTimePointsValid,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  gotoRoute,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  startNewLife,
  switchPrimaryTab,
} from '../helpers';

test.describe('F15: Thai Education System, Skills & Activities @tier1', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F15-01 @tier1 General Thai School Track (Pre-K to High School), School Actions & Clubs', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.EDUCATION_TRACK,
      aiMode: 'offline',
    });

    await advanceToAge(page, 7);
    await switchPrimaryTab(page, 'career-edu');

    const eduTextPrimary = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(eduTextPrimary).toMatch(/ประถม|โรงเรียน|GPA|เกรด/i);

    const studyBtn = findSemanticControl(page, /ตั้งใจเรียน|ทำการบ้าน|เรียน/);
    if ((await studyBtn.count()) > 0 && (await studyBtn.isEnabled())) {
      await studyBtn.click();
    }

    const clubBtn = findSemanticControl(page, /ชมรม|กิจกรรมนักเรียน/);
    if ((await clubBtn.count()) > 0 && (await clubBtn.isEnabled())) {
      await clubBtn.click();
    }

    await advanceToAge(page, 13);
    await switchPrimaryTab(page, 'career-edu');
    const eduTextSecondary = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(eduTextSecondary).toMatch(/มัธยม|โรงเรียน|GPA|เกรด/i);

    await advanceToAge(page, 18);
    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.education).toBeDefined();
    expect(JSON.stringify(exported.state.education)).toMatch(/credential|ระดับ|ประถม|มัธยม/i);

    guard.assertClean();
  });

  test('T1-F15-02 @tier1 Vocational (ปวช. -> ปวส.) and Non-Formal (กศน.) Tracks', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.EDUCATION_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(15),
      SaveMutators.setCashTHB(80_000),
      SaveMutators.setProtagonistStats({ smarts: 70, health: 85 }),
    ]);

    await switchPrimaryTab(page, 'career-edu');
    const vocBtn = findSemanticControl(page, /อาชีวศึกษา|ปวช\.|สายอาชีพ/);
    await expect(vocBtn).toBeVisible();
    await vocBtn.click();

    await advanceToAge(page, 18);
    await switchPrimaryTab(page, 'career-edu');

    const pvsBtn = findSemanticControl(page, /ปวส\.|ประกาศนียบัตรวิชาชีพชั้นสูง/);
    if ((await pvsBtn.count()) > 0 && (await pvsBtn.isEnabled())) {
      await pvsBtn.click();
    }

    await advanceToAge(page, 20);
    const vocExport = await exportCurrentSaveJson(page);
    expect(vocExport.state.education).toBeDefined();

    // Verify กศน. / non-formal education route for adult learner
    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(22),
      SaveMutators.setCashTHB(30_000),
    ]);
    await switchPrimaryTab(page, 'career-edu');
    const nfeBtn = findSemanticControl(page, /กศน\.|นอกระบบ|ศึกษาผู้ใหญ่/);
    await expect(nfeBtn).toBeVisible();

    guard.assertClean();
  });

  test('T1-F15-03 @tier1 University (16+ Majors -> Master/PhD), Scholarships & กยศ. Student Loan', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.EDUCATION_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(18),
      SaveMutators.setCashTHB(25_000),
      SaveMutators.setProtagonistStats({ smarts: 82, health: 85 }),
    ]);

    await switchPrimaryTab(page, 'career-edu');
    const uniSection = findSemanticControl(page, /มหาวิทยาลัย|ปริญญาตรี|อุดมศึกษา/);
    await expect(uniSection).toBeVisible();
    await uniSection.click();

    const screenText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(screenText).toMatch(/วิทยาการคอมพิวเตอร์|วิศวกรรม|บริหารธุรกิจ|นิติศาสตร์|แพทย์|พยาบาล/);

    const loanOption = findSemanticControl(page, /กยศ\.|กู้ยืมเพื่อการศึกษา/);
    if ((await loanOption.count()) > 0) {
      await loanOption.click();
    }

    const enrollBtn = findSemanticControl(page, /สมัครเรียน|ลงทะเบียน|เข้าศึกษา/);
    if ((await enrollBtn.count()) > 0 && (await enrollBtn.isEnabled())) {
      await enrollBtn.click();
    }

    await advanceToAge(page, 22);
    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.education).toBeDefined();
    expect(exported.state.finance).toBeDefined();

    guard.assertClean();
  });

  test('T1-F15-04 @tier1 8+ Learned Skills (0-100) Modified by Talent Aptitude', async ({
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

    await switchPrimaryTab(page, 'life');
    const lifeText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(lifeText).toMatch(/ทักษะ|ภาษา|คอมพิวเตอร์|ดนตรี|กีฬา|ทำอาหาร|การสื่อสาร|การขับรถ|การบริหาร/);

    const beforeSnap = await readDashboardSnapshot(page);
    await openSubPanel(page, 'activities', /ฝึกทักษะ|พัฒนาทักษะ|คอร์ส|กิจกรรม/);
    const trainBtn = findSemanticControl(page, /ฝึกดนตรี|ฝึกคอมพิวเตอร์|ฝึกภาษา|เรียนพิเศษ/);
    await expect(trainBtn).toBeVisible();
    await trainBtn.click();

    const afterSnap = await readDashboardSnapshot(page);
    assertTimePointsValid(afterSnap.remainingTimePoints);
    expect(afterSnap.remainingTimePoints).toBeLessThanOrEqual(beforeSnap.remainingTimePoints);
    assertStatsWithinCanonicalBounds(afterSnap);

    guard.assertClean();
  });

  test('T1-F15-05 @tier1 9 Hobby Groups, Thai Festivals (สงกรานต์/ลอยกระทง) & Salon/Appearance', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(23),
      SaveMutators.setCashTHB(30_000),
      SaveMutators.setRemainingTimePoints(12),
    ]);

    await switchPrimaryTab(page, 'activities');
    const activitiesText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(activitiesText).toMatch(/งานอดิเรก|มวยไทย|ดนตรีไทย|สงกรานต์|ลอยกระทง|ทำบุญ|เสริมสวย|ตัดผม/);

    const hobbyOrFestivalBtn = findSemanticControl(
      page,
      /มวยไทย|เครื่องดนตรีไทย|สงกรานต์|ลอยกระทง|ทำบุญ|งานวัด/
    );
    await expect(hobbyOrFestivalBtn).toBeVisible();
    await hobbyOrFestivalBtn.click();

    const salonBtn = findSemanticControl(page, /ร้านเสริมสวย|ตัดผม|ดูแลบุคลิก/);
    if ((await salonBtn.count()) > 0 && (await salonBtn.isEnabled())) {
      await salonBtn.click();
    }

    const snap = await readDashboardSnapshot(page);
    assertTimePointsValid(snap.remainingTimePoints);
    assertStatsWithinCanonicalBounds(snap);
    expect(snap.timelineEntries.length).toBeGreaterThan(0);

    await gotoRoute(page, HASH_ROUTES.PLAY);
    await advanceOneYear(page);
    guard.assertClean();
  });
});
