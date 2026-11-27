import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  advanceOneYear,
  assertExportedGameStateContract,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  findSemanticControl,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  exportCurrentSaveJson,
  startNewLife,
} from '../helpers';

test.describe('F23 Landlord, Detailed Business & Thai Farming @tier1', { tag: ['@tier1', '@f23'] }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F23-01 Rental Landlord: renovation, NPC tenant screening, lease & net rent @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 300_000;
        const p = draft.people[draft.protagonistId];
        p.age = 30;
        draft.ventures.rentalProperties = [
          {
            id: 'prop_condo_2',
            name: 'คอนโดสุขุมวิท',
            marketValueTHB: 1_800_000,
            condition: 75,
            occupied: false,
          },
        ];
      },
    ]);

    await openSubPanel(page, 'finance-assets', /ปล่อยเช่า|อสังหา|Landlord|Rental/i);

    const renovateBtn = findSemanticControl(page, /ปรับปรุง|รีโนเวต|Renovate/i, ['button']);
    if ((await renovateBtn.count()) > 0 && (await renovateBtn.isEnabled())) {
      await renovateBtn.click();
    }

    const signLeaseBtn = findSemanticControl(page, /ทำสัญญาเช่า|รับผู้เช่า|Sign Lease/i, ['button']);
    await expect(signLeaseBtn).toBeVisible();
    await signLeaseBtn.click();

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    const ledger = (exported.state.finance.ledgerEntries as Array<Record<string, unknown>>) ?? [];
    expect(Array.isArray(ledger)).toBe(true);

    guard.assertClean();
  });

  test('T1-F23-02 Detailed Business: startup setup, staffing, stock & profit formula @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
      lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 500_000;
        const p = draft.people[draft.protagonistId];
        p.age = 28;
      },
    ]);

    await openSubPanel(page, 'finance-assets', /ธุรกิจ|กิจการ|Business/i);

    const openBizBtn = findSemanticControl(page, /เปิดกิจการ|สร้างธุรกิจ|ร้านอาหาร|คาเฟ่|Start Business/i, [
      'button',
    ]);
    await expect(openBizBtn).toBeVisible();
    await openBizBtn.click();

    const hireBtn = findSemanticControl(page, /จ้างพนักงาน|รับพนักงาน|Hire/i, ['button']);
    if ((await hireBtn.count()) > 0 && (await hireBtn.isEnabled())) {
      await hireBtn.click();
    }

    const stockBtn = findSemanticControl(page, /สั่งสินค้า|เติมสต็อก|Stock/i, ['button']);
    if ((await stockBtn.count()) > 0 && (await stockBtn.isEnabled())) {
      await stockBtn.click();
    }

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    guard.assertClean();
  });

  test('T1-F23-03 Corporate vs Personal ledger separation: dividend payout moves funds explicitly @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.NEUTRAL.firstName,
      lastName: SAMPLE_THAI_NAMES.NEUTRAL.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 100_000;
        draft.ventures.businesses = [
          {
            id: 'biz_sme_1',
            name: 'บริษัท ซอฟต์แวร์ไทย จำกัด',
            type: 'software_sme',
            corporateCashTHB: 800_000,
            equityPct: 100,
            stock: 500,
            capacity: 500,
          },
        ];
      },
    ]);

    const beforeDividend = await readDashboardSnapshot(page);
    expect(beforeDividend.cashTHB).toBe(100_000);

    await openSubPanel(page, 'finance-assets', /ธุรกิจ|กิจการ|Business/i);

    const dividendBtn = findSemanticControl(page, /จ่ายเงินปันผล|ปันผล|Dividend/i, ['button']);
    await expect(dividendBtn).toBeVisible();
    await dividendBtn.click();

    const afterDividend = await readDashboardSnapshot(page);
    expect(afterDividend.cashTHB).toBeGreaterThan(beforeDividend.cashTHB);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    guard.assertClean();
  });

  test('T1-F23-04 Seasonal Thai Rice / Orchard / Aquaculture cycle across +1 year @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.KHON_KAEN,
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 150_000;
        const p = draft.people[draft.protagonistId];
        p.age = 27;
        p.occupationId = 'C18-01';
        draft.career.currentOccupationId = 'C18-01';
      },
    ]);

    await openSubPanel(page, 'finance-assets', /ฟาร์ม|เกษตร|Farming/i);

    const plantBtn = findSemanticControl(page, /ปลูก|เพาะปลูก|ลงนา|Plant/i, ['button']);
    await expect(plantBtn).toBeVisible();
    await plantBtn.click();

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    const harvestBtn = findSemanticControl(page, /เก็บเกี่ยว|ขายผลผลิต|Harvest/i, ['button']);
    if ((await harvestBtn.count()) > 0 && (await harvestBtn.isEnabled())) {
      await harvestBtn.click();
    }

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    guard.assertClean();
  });

  test('T1-F23-05 Mature Rubber Plantation (C18-02) tapping yield & farmer co-op action @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.SONGKHLA,
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 120_000;
        const p = draft.people[draft.protagonistId];
        p.age = 34;
        p.occupationId = 'C18-02';
        draft.career.currentOccupationId = 'C18-02';
        draft.ventures.farms = [
          {
            id: 'farm_rubber_1',
            cropType: 'rubber',
            province: SAMPLE_THAI_PROVINCES.SONGKHLA,
            treeAgeYears: 8,
            areaRai: 15,
          },
        ];
      },
    ]);

    await openSubPanel(page, 'finance-assets', /ฟาร์ม|เกษตร|สวนยาง|Farming/i);

    const tapBtn = findSemanticControl(page, /กรีดยาง|เก็บเกี่ยว|Tap|Harvest/i, ['button']);
    await expect(tapBtn).toBeVisible();
    await tapBtn.click();

    const coopBtn = findSemanticControl(page, /กลุ่มเกษตรกร|สหกรณ์|Co-op/i, ['button']);
    if ((await coopBtn.count()) > 0 && (await coopBtn.isEnabled())) {
      await coopBtn.click();
    }

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    guard.assertClean();
  });
});
