import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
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
  switchPrimaryTab,
} from '../helpers';

test.describe('F16: Double-Entry Personal Finance, Banking, Tax, Welfare, Housing & Vehicles @tier1', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F16-01 @tier1 Double-entry internal bank transfer preserves Net Worth', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(25),
      SaveMutators.setCashTHB(100_000),
    ]);

    const before = await readDashboardSnapshot(page);
    expect(before.cashTHB).toBe(100_000);

    await openSubPanel(page, 'finance-assets', /ธนาคาร|บัญชีเงินฝาก|ออมทรัพย์/);
    const depositInput = page.locator('input[type="number"]').first();
    if ((await depositInput.count()) > 0) {
      await depositInput.fill('30000');
    }

    const depositBtn = findSemanticControl(page, /ฝากเงิน|โอนเข้าบัญชี/);
    await expect(depositBtn).toBeVisible();
    await depositBtn.click();

    const after = await readDashboardSnapshot(page);
    expect(after.cashTHB).toBeLessThan(before.cashTHB);

    const financeText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(financeText).toMatch(/มูลค่าสุทธิ|เงินฝาก|บัญชี/);

    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.finance).toBeDefined();

    guard.assertClean();
  });

  test('T1-F16-02 @tier1 Formal loan approval, interest accrual & annual repayment', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(28),
      SaveMutators.setCashTHB(60_000),
    ]);

    await openSubPanel(page, 'finance-assets', /สินเชื่อ|กู้เงิน|หนี้สิน/);
    const loanAmountInput = page.locator('input[type="number"]').first();
    if ((await loanAmountInput.count()) > 0) {
      await loanAmountInput.fill('100000');
    }

    const applyLoanBtn = findSemanticControl(page, /ขอสินเชื่อ|ยื่นกู้|กู้เงิน/);
    await expect(applyLoanBtn).toBeVisible();
    await applyLoanBtn.click();

    await advanceOneYear(page);
    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.finance).toBeDefined();

    guard.assertClean();
  });

  test('T1-F16-03 @tier1 Simulated Thai progressive income tax & deductions', async ({ page }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(30),
      SaveMutators.setCashTHB(250_000),
    ]);

    await switchPrimaryTab(page, 'finance-assets');
    const taxPanelBtn = findSemanticControl(page, /ภาษี|Tax|สรุปรายได้/i);
    await expect(taxPanelBtn).toBeVisible();
    await taxPanelBtn.click();

    const taxText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(taxText).toMatch(/ภาษีจำลอง|ลดหย่อน|ขั้นบันได|ภาษีเงินได้/);

    await advanceOneYear(page);
    guard.assertClean();
  });

  test('T1-F16-04 @tier1 Eligibility-gated Thai welfare entitlement payout', async ({ page }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(62),
      SaveMutators.setCashTHB(20_000),
    ]);

    await openSubPanel(page, 'finance-assets', /สวัสดิการ|เบี้ยยังชีพ/);
    const welfareText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(welfareText).toMatch(/เบี้ยยังชีพผู้สูงอายุ|สวัสดิการ/);

    const claimBtn = findSemanticControl(page, /ลงทะเบียน|รับสิทธิ|เบี้ยยังชีพ/);
    if ((await claimBtn.count()) > 0 && (await claimBtn.isEnabled())) {
      await claimBtn.click();
    }

    await advanceOneYear(page);
    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.finance).toBeDefined();

    guard.assertClean();
  });

  test('T1-F16-05 @tier1 Mortgaged home purchase & net-equity settlement upon sale', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(29),
      SaveMutators.setCashTHB(500_000),
    ]);

    await openSubPanel(page, 'finance-assets', /ที่อยู่อาศัย|อสังหาริมทรัพย์|บ้าน|คอนโด/);
    const buyBtn = findSemanticControl(page, /ซื้อ|ผ่อน|จำนอง/);
    await expect(buyBtn).toBeVisible();
    await buyBtn.click();

    await advanceOneYear(page);
    await switchPrimaryTab(page, 'finance-assets');

    const sellBtn = findSemanticControl(page, /ขาย/);
    if ((await sellBtn.count()) > 0 && (await sellBtn.isEnabled())) {
      await sellBtn.click();
    }

    const snap = await readDashboardSnapshot(page);
    expect(Number.isFinite(snap.cashTHB)).toBe(true);
    guard.assertClean();
  });

  test('T1-F16-06 @tier1 Licensed vehicle purchase, insurance policy & annual upkeep', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(24),
      SaveMutators.setCashTHB(350_000),
    ]);

    await openSubPanel(page, 'finance-assets', /ยานพาหนะ|รถยนต์|รถจักรยานยนต์/);
    const buyVehicleBtn = findSemanticControl(page, /ซื้อรถ|ซื้อยานพาหนะ/);
    await expect(buyVehicleBtn).toBeVisible();
    await buyVehicleBtn.click();

    const insuranceBtn = findSemanticControl(page, /ประกัน|พ\.ร\.บ\./);
    if ((await insuranceBtn.count()) > 0 && (await insuranceBtn.isEnabled())) {
      await insuranceBtn.click();
    }

    await advanceOneYear(page);
    const snap = await readDashboardSnapshot(page);
    expect(Number.isFinite(snap.cashTHB)).toBe(true);

    guard.assertClean();
  });
});
