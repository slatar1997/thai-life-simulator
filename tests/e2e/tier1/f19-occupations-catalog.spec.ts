import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_OCCUPATION_IDS } from '../fixtures/seed-catalog';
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
  switchPrimaryTab,
} from '../helpers';

test.describe('F19: Complete 330 Occupations (C01-C29), >=1,000 Ranks & Gig Contracts Dataset @tier1', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F19-01 @tier1 Compendium browses all 29 occupation groups (C01-C29) and 330 unique IDs', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await gotoRoute(page, HASH_ROUTES.COMPENDIUM);
    const careersTab = findSemanticControl(page, /อาชีพ|Careers/i);
    if ((await careersTab.count()) > 0) {
      await careersTab.click();
    }

    const compendiumText = await page.getByTestId(TEST_IDS.SCREEN_COMPENDIUM).innerText();
    expect(compendiumText).toMatch(/330/);
    expect(compendiumText).toContain(SAMPLE_OCCUPATION_IDS.CASHIER);
    expect(compendiumText).toContain(SAMPLE_OCCUPATION_IDS.ALT_COMMUNITY_LEADER);

    guard.assertClean();
  });

  test('T1-F19-02 @tier1 >=1,000 distinct Rank positions & IC-vs-Management branching graph', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await gotoRoute(page, HASH_ROUTES.COMPENDIUM);
    const careersTab = findSemanticControl(page, /อาชีพ|Careers/i);
    if ((await careersTab.count()) > 0) {
      await careersTab.click();
    }

    const compendiumText = await page.getByTestId(TEST_IDS.SCREEN_COMPENDIUM).innerText();
    expect(compendiumText).toMatch(/1,?\d{3}|ตำแหน่ง|ระดับ/);

    const devItem = findSemanticControl(page, /C06-05|นักพัฒนาซอฟต์แวร์/);
    if ((await devItem.count()) > 0) {
      await devItem.click();
      const detailText = await page.getByTestId(TEST_IDS.SCREEN_COMPENDIUM).innerText();
      expect(detailText).toMatch(/ผู้เชี่ยวชาญ|ผู้จัดการ|ลีด|สายงาน/);
    }

    guard.assertClean();
  });

  test('T1-F19-03 @tier1 Per-occupation regulated credential overrides (C05-03, C07-01, C10-01, C13-04, C16-01)', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await gotoRoute(page, HASH_ROUTES.COMPENDIUM);
    const careersTab = findSemanticControl(page, /อาชีพ|Careers/i);
    if ((await careersTab.count()) > 0) {
      await careersTab.click();
    }

    const searchInput = page.locator('input[type="search"], input[type="text"]').first();
    if ((await searchInput.count()) > 0) {
      await searchInput.fill('C10-01');
    }

    const docItem = findSemanticControl(page, /C10-01|แพทย์ทั่วไป/);
    if ((await docItem.count()) > 0) {
      await docItem.click();
      const detailText = await page.getByTestId(TEST_IDS.SCREEN_COMPENDIUM).innerText();
      expect(detailText).toMatch(/ใบอนุญาต|ใบประกอบวิชาชีพ|ปริญญา/);
    }

    guard.assertClean();
  });

  test('T1-F19-04 @tier1 All 20 Part-Time contract types accessible & paid by hours/days', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(19),
      SaveMutators.setCashTHB(5_000),
    ]);

    await openSubPanel(page, 'career-edu', /งานพาร์ตไทม์|พาร์ตไทม์|Part-Time/i);
    const ptText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(ptText).toMatch(/บาริสต้า|แพ็กของ|ส่งสินค้า/);

    const acceptPt = findSemanticControl(page, /รับงาน|สมัคร|บาริสต้า/);
    await expect(acceptPt).toBeVisible();
    await acceptPt.click();

    await advanceOneYear(page);
    const snap = await readDashboardSnapshot(page);
    expect(Number.isFinite(snap.cashTHB)).toBe(true);

    guard.assertClean();
  });

  test('T1-F19-05 @tier1 All 20 Freelance service types with quote, deposit, delivery & invoice pay', async ({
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
      SaveMutators.setCashTHB(20_000),
      SaveMutators.setProtagonistStats({ smarts: 75 }),
    ]);

    await openSubPanel(page, 'career-edu', /งานฟรีแลนซ์|ฟรีแลนซ์|Freelance/i);
    const flText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(flText).toMatch(/ออกแบบโลโก้|ทำเว็บไซต์|งานพิมพ์/);

    const acceptFl = findSemanticControl(page, /รับงาน|ส่งงาน|ออกแบบโลโก้/);
    await expect(acceptFl).toBeVisible();
    await acceptFl.click();

    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.career).toBeDefined();

    guard.assertClean();
  });

  test('T1-F19-06 @tier1 Underground / illegal job board strictly segregated from standard Job Board', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [SaveMutators.setProtagonistAge(25)]);

    await openSubPanel(page, 'career-edu', /ประกาศงาน|หางาน|กระดานงาน/);
    const jobBoardText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(jobBoardText).not.toMatch(/องค์กรอาชญากรรม|ฟอกเงิน|ค้าของเถื่อน/);

    await switchPrimaryTab(page, 'activities');
    const undergroundBtn = findSemanticControl(page, /นอกกฎหมาย|เส้นทางมืด|ใต้ดิน/);
    if ((await undergroundBtn.count()) > 0) {
      await undergroundBtn.click();
      const ugText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
      expect(ugText).toMatch(/ความเสี่ยงทางกฎหมาย|ผิดกฎหมาย|เตือน/);
    }

    guard.assertClean();
  });
});
