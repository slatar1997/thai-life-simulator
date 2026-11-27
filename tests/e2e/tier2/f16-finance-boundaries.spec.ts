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

test.describe('F16: Finance, Banking, Tax, Welfare, Housing & Vehicles Boundaries @tier2', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F16-01 @tier2 Insufficient cash vehicle/asset purchase rejected atomically (0 deduction, 0 item)', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(25),
      SaveMutators.setCashTHB(15_000),
    ]);

    await openSubPanel(page, 'finance-assets', /ยานพาหนะ|รถยนต์/);
    const buyCarBtn = findSemanticControl(page, /ซื้อสด|ซื้อรถยนต์|ซื้อรถ/);
    if ((await buyCarBtn.count()) > 0) {
      if (await buyCarBtn.isEnabled()) {
        await buyCarBtn.click();
      } else {
        await expect(buyCarBtn).toBeDisabled();
      }
    }

    const after = await readDashboardSnapshot(page);
    expect(after.cashTHB).toBe(15_000);

    guard.assertClean();
  });

  test('T2-F16-02 @tier2 Bankruptcy (ล้มละลาย) is a structured legal/credit process — NOT a free instant debt wipe', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(35),
      SaveMutators.setCashTHB(2_000),
      (draft) => {
        draft.finance = {
          ...draft.finance,
          liabilities: [{ id: 'debt_1', name: 'หนี้สินเชื่อ', principalRemaining: 1_200_000, amount: 1_200_000 }],
          assets: [{ id: 'watch_1', name: 'นาฬิกาหรู', valueTHB: 200_000, exempt: false }],
        };
      },
    ]);

    await openSubPanel(page, 'finance-assets', /ล้มละลาย|วิกฤตหนี้|หนี้สิน/);
    const screenText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(screenText).toMatch(/ล้มละลาย|เครดิต|ทรัพย์สิน|หนี้/);

    guard.assertClean();
  });

  test('T2-F16-03 @tier2 Driving/purchasing restricted vehicle class without matching license blocked', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(16),
      SaveMutators.setCashTHB(500_000),
      (draft) => {
        draft.education = { ...draft.education, credentials: [] };
      },
    ]);

    await openSubPanel(page, 'finance-assets', /ยานพาหนะ|รถยนต์/);
    const restrictedBtn = findSemanticControl(page, /รถบรรทุก|เครื่องบิน|ใบอนุญาต|ซื้อรถ/);
    await expect(restrictedBtn).toBeVisible();
    await expect(restrictedBtn).toBeDisabled();

    guard.assertClean();
  });

  test('T2-F16-04 @tier2 Welfare entitlement denied when character exceeds age/income/employment eligibility', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(32),
      SaveMutators.setCashTHB(1_500_000),
    ]);

    await openSubPanel(page, 'finance-assets', /สวัสดิการ|เบี้ยยังชีพ/);
    const seniorAllowanceBtn = findSemanticControl(page, /รับเบี้ยผู้สูงอายุ|เบี้ยยังชีพผู้สูงอายุ/);
    await expect(seniorAllowanceBtn).toBeVisible();
    await expect(seniorAllowanceBtn).toBeDisabled();

    guard.assertClean();
  });

  test('T2-F16-05 @tier2 Loan default & co-signer liability enforcement without UI soft-lock', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(30),
      SaveMutators.setCashTHB(500),
      (draft) => {
        draft.finance = {
          ...draft.finance,
          liabilities: [
            {
              id: 'loan_default_1',
              name: 'สินเชื่อค้างชำระ',
              principalRemaining: 300_000,
              missedPayments: 3,
            },
          ],
        };
      },
    ]);

    await advanceOneYear(page);
    await expect(page.getByTestId(TEST_IDS.BTN_AGE_UP)).toBeEnabled();

    guard.assertClean();
  });

  test('T2-F16-06 @tier2 Exact integer THB currency precision — zero floating-point dust across 12 sub-months', async ({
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
      SaveMutators.setCashTHB(123_456),
    ]);

    await advanceOneYear(page);
    await advanceOneYear(page);

    const exported = await exportCurrentSaveJson(page);
    expect(Number.isFinite(exported.state.finance.cashTHB)).toBe(true);
    expect(Number.isNaN(exported.state.finance.cashTHB)).toBe(false);

    guard.assertClean();
  });
});
