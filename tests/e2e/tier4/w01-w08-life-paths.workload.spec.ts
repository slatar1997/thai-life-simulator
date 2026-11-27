import { expect, test } from '@playwright/test';
import {
  HASH_ROUTES,
  TEST_IDS,
  advanceOneYear,
  advanceToAge,
  advanceUntilDeath,
  assertBuddhistEraMatchesCE,
  assertExportedGameStateContract,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  chooseEventOption,
  clearBrowserPersistence,
  continueAsLivingHeir,
  exportCurrentSaveJson,
  findSemanticControl,
  gotoRoute,
  isDeathSummaryVisible,
  isEventModalVisible,
  openSubPanel,
  readDashboardSnapshot,
  saveToSlot,
  startNewLife,
  switchPrimaryTab,
} from '../helpers';
import { E2E_SEEDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';

test.describe('Tier 4 Workloads W01-W08: Full Birth-to-Death & Multi-Gen Life Paths @tier4', { tag: '@tier4' }, () => {
  test.setTimeout(180_000);

  test('W01: Isan Rural Child -> Vocational Track -> Bangkok Career/SME -> Natural Death', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.KHON_KAEN,
      lifeSeed: 'W01-ISAN-SME-2026',
      aiMode: 'offline',
    });

    await advanceToAge(page, 15);
    await switchPrimaryTab(page, 'career-edu');
    const studyBtn = findSemanticControl(page, /ปวช\.|อาชีวะ|ตั้งใจเรียน|เรียน/i, ['button']);
    await expect(studyBtn).toBeVisible();
    await studyBtn.click();
    if (await isEventModalVisible(page)) await chooseEventOption(page);

    await advanceToAge(page, 22);
    await openSubPanel(page, 'activities', /ย้ายจังหวัด|ย้ายที่อยู่|เดินทาง/i);
    const destSelect = page.locator('select').filter({ hasText: /กรุงเทพมหานคร/ }).first();
    if ((await destSelect.count()) > 0 && (await destSelect.isVisible())) {
      await destSelect.selectOption({ label: SAMPLE_THAI_PROVINCES.BANGKOK }).catch(async () => {
        await destSelect.selectOption(SAMPLE_THAI_PROVINCES.BANGKOK);
      });
    }
    const confirmMove = findSemanticControl(page, /ยืนยัน|ย้าย|ตกลง/i, ['button']);
    if ((await confirmMove.count()) > 0 && (await confirmMove.isVisible())) {
      await confirmMove.click();
    }

    await switchPrimaryTab(page, 'finance-assets');
    const finText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(finText).toMatch(/การเงิน|ธุรกิจ|ทรัพย์สิน|เงินสด/);

    const summary = await advanceUntilDeath(page, 120);
    expect(summary.deathCause.length).toBeGreaterThan(0);
    expect(Number.isFinite(summary.estateNetWorthTHB)).toBe(true);
    guard.assertClean();
  });

  test('W02: Medical Scholar -> Marriage & Child -> Natural Death -> Living-Heir Dynasty Continuation', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
      lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
      aiMode: 'offline',
    });

    await advanceToAge(page, 18);
    await switchPrimaryTab(page, 'career-edu');
    const eduText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(eduText).toMatch(/การศึกษา|มหาวิทยาลัย|แพทย์|เรียน|อาชีพ/);

    await advanceToAge(page, 26);
    await switchPrimaryTab(page, 'relationships');

    // Drive romance/marriage & child/adoption action in adulthood
    const romanceBtn = findSemanticControl(page, /หาคู่|จีบ|ออกเดท|ความรัก|แต่งงาน|สมรส/i, ['button']);
    await expect(romanceBtn).toBeVisible();
    await romanceBtn.click();
    if (await isEventModalVisible(page)) await chooseEventOption(page);

    await advanceToAge(page, 29);
    await switchPrimaryTab(page, 'relationships');
    const familyBtn = findSemanticControl(page, /แต่งงาน|สมรส|มีบุตร|รับเลี้ยง|ครอบครัว/i, ['button']);
    if ((await familyBtn.count()) > 0 && (await familyBtn.isVisible()) && (await familyBtn.isEnabled())) {
      await familyBtn.click();
      if (await isEventModalVisible(page)) await chooseEventOption(page);
    }

    const summary = await advanceUntilDeath(page, 120);
    expect(summary.deathCause.length).toBeGreaterThan(0);
    expect(summary.availableHeirIds.length).toBeGreaterThan(0);

    const heirSnap = await continueAsLivingHeir(page);
    assertBuddhistEraMatchesCE(heirSnap.yearBE, heirSnap.yearCE);
    assertStatsWithinCanonicalBounds(heirSnap);

    for (let i = 0; i < 5; i++) {
      const step = await advanceOneYear(page);
      if (step.deathSummary) break;
    }

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    expect(exported.state.meta.generationIndex).toBeGreaterThanOrEqual(2);
    guard.assertClean();
  });

  test('W03: Indie Musician / Creator -> Fame & Work Projects -> Compendium & Life Summary', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
      lifeSeed: 'W03-MUSIC-IDOL-01',
      aiMode: 'offline',
    });

    await advanceToAge(page, 16);
    await switchPrimaryTab(page, 'activities');
    const hobbyBtn = findSemanticControl(page, /ดนตรี|ร้องเพลง|งานอดิเรก|ฝึก/i, ['button']);
    await expect(hobbyBtn).toBeVisible();
    await hobbyBtn.click();
    if (await isEventModalVisible(page)) await chooseEventOption(page);

    await advanceToAge(page, 35);
    const midSnap = await readDashboardSnapshot(page);
    assertStatsWithinCanonicalBounds(midSnap);
    expect(midSnap.age).toBe(35);

    const summary = await advanceUntilDeath(page, 120);
    expect(summary.deathCause.length).toBeGreaterThan(0);

    await page.getByTestId(TEST_IDS.BTN_NEW_LIFE_FROM_SUMMARY).click();
    await gotoRoute(page, HASH_ROUTES.COMPENDIUM);
    const compText = await page.getByTestId(TEST_IDS.SCREEN_COMPENDIUM).innerText();
    expect(compText.length).toBeGreaterThan(50);
    guard.assertClean();
  });

  test('W04: Thai Civil Servant Path -> Provincial Career -> Senior Retirement & Pension Years', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
      lifeSeed: 'W04-CIVIL-SERVICE-04',
      aiMode: 'offline',
    });

    await advanceToAge(page, 23);
    await openSubPanel(page, 'career-edu', /ราชการ|สอบบรรจุ|กระดานงาน|อาชีพ/i);
    const careerText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(careerText).toMatch(/งาน|อาชีพ|ราชการ|สมัคร/);

    await advanceToAge(page, 62);
    if (!(await isDeathSummaryVisible(page))) {
      const seniorSnap = await readDashboardSnapshot(page);
      expect(seniorSnap.age).toBeGreaterThanOrEqual(60);
      assertStatsWithinCanonicalBounds(seniorSnap);
    }

    const summary = await advanceUntilDeath(page, 120);
    expect(summary.deathCause.length).toBeGreaterThan(0);
    guard.assertClean();
  });

  test('W05: Thai Conscription Age 21 -> Police/Public Service -> Retirement & Life Summary', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      gender: 'male',
      birthProvince: SAMPLE_THAI_PROVINCES.NAKHON_RATCHASIMA,
      lifeSeed: 'W05-CONSCRIPTION-05',
      aiMode: 'offline',
    });

    await advanceToAge(page, 21);
    const snap21 = await readDashboardSnapshot(page);
    expect(snap21.age).toBe(21);
    assertStatsWithinCanonicalBounds(snap21);

    await switchPrimaryTab(page, 'career-edu');
    const careerText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(careerText.length).toBeGreaterThan(0);

    const summary = await advanceUntilDeath(page, 120);
    expect(summary.deathCause.length).toBeGreaterThan(0);
    guard.assertClean();
  });

  test('W06: Temple Merit & Voluntary Lifestyle -> Community Service -> Senior Life Completion', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      birthProvince: SAMPLE_THAI_PROVINCES.PHUKET,
      lifeSeed: 'W06-TEMPLE-MERIT-06',
      aiMode: 'offline',
    });

    await advanceToAge(page, 22);
    await switchPrimaryTab(page, 'activities');
    const meritBtn = findSemanticControl(page, /ทำบุญ|วัด|บวช|สงกรานต์/i, ['button']);
    await expect(meritBtn).toBeVisible();
    await meritBtn.click();
    if (await isEventModalVisible(page)) await chooseEventOption(page);

    const summary = await advanceUntilDeath(page, 120);
    expect(summary.deathCause.length).toBeGreaterThan(0);
    guard.assertClean();
  });

  test('W07: Low-Cash Survival -> Financial Recovery -> Positive Net Worth & Achievements', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      birthProvince: SAMPLE_THAI_PROVINCES.CHONBURI,
      lifeSeed: E2E_SEEDS.LAW_PRISON,
      aiMode: 'offline',
    });

    await advanceToAge(page, 25);
    const snap25 = await readDashboardSnapshot(page);
    expect(snap25.cashTHB).toBeGreaterThanOrEqual(0);
    assertStatsWithinCanonicalBounds(snap25);

    await saveToSlot(page, 1);
    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    await gotoRoute(page, HASH_ROUTES.PLAY);
    const summary = await advanceUntilDeath(page, 120);
    expect(summary.deathCause.length).toBeGreaterThan(0);
    guard.assertClean();
  });

  test('W08: Southern Farmer -> Seasonal Cycles -> Property & Estate Settlement', async ({ page }) => {
    const guard = attachRuntimeGuard(page);
    await clearBrowserPersistence(page);

    await startNewLife(page, {
      mode: 'normal',
      birthProvince: SAMPLE_THAI_PROVINCES.SONGKHLA,
      lifeSeed: 'W08-RUBBER-FARM-08',
      aiMode: 'offline',
    });

    await advanceToAge(page, 25);
    await switchPrimaryTab(page, 'finance-assets');
    const finText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(finText).toMatch(/การเงิน|ทรัพย์สิน|เงินสด/);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    await gotoRoute(page, HASH_ROUTES.PLAY);
    const summary = await advanceUntilDeath(page, 120);
    expect(summary.deathCause.length).toBeGreaterThan(0);
    expect(Number.isFinite(summary.estateNetWorthTHB)).toBe(true);
    guard.assertClean();
  });
});
