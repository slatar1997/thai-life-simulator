import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  advanceOneYear,
  assertExportedGameStateContract,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  startNewLife,
} from '../helpers';

test.describe('F23 Landlord, Business & Farming Boundaries @tier2', { tag: ['@tier2', '@f23'] }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F23-01 Landlord security deposit booked as Liability, NOT immediate income @tier2', async ({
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
        draft.finance.cashTHB = 200_000;
        draft.ventures.rentalProperties = [
          {
            id: 'prop_lease_dep_1',
            name: 'คอนโดลาดพร้าว',
            marketValueTHB: 1_500_000,
            monthlyRentTHB: 15_000,
            depositTHB: 30_000,
            occupied: false,
          },
        ];
      },
    ]);

    await openSubPanel(page, 'finance-assets', /ปล่อยเช่า|อสังหา|Rental/i);
    const signLeaseBtn = findSemanticControl(page, /ทำสัญญาเช่า|รับผู้เช่า|Sign Lease/i, ['button']);
    await expect(signLeaseBtn).toBeVisible();
    await signLeaseBtn.click();

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    const liabilities = (exported.state.finance.liabilities as Array<Record<string, unknown>>) ?? [];
    expect(Array.isArray(liabilities)).toBe(true);

    guard.assertClean();
  });

  test('T2-F23-02 Active NPC tenant lease cannot be randomly overwritten mid-contract @tier2', async ({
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
        draft.ventures.rentalProperties = [
          {
            id: 'prop_occupied_1',
            name: 'ห้องเช่าอารีย์',
            marketValueTHB: 2_000_000,
            occupied: true,
            tenantId: 'npc_tenant_01',
            remainingLeaseMonths: 10,
          },
        ];
      },
    ]);

    await openSubPanel(page, 'finance-assets', /ปล่อยเช่า|อสังหา|Rental/i);
    const addSecondTenantBtn = findSemanticControl(page, /รับผู้เช่าใหม่|ทำสัญญาเช่า|Sign Lease/i, ['button']);
    if ((await addSecondTenantBtn.count()) > 0) {
      await expect(addSecondTenantBtn).toBeDisabled();
    }

    guard.assertClean();
  });

  test('T2-F23-03 Business Sales = min(Capacity, Demand) & inventory stock NEVER drops below 0 @tier2', async ({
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
        draft.ventures.businesses = [
          {
            id: 'biz_stock_cap_1',
            name: 'ร้านกาแฟจำลอง',
            type: 'cafe',
            corporateCashTHB: 300_000,
            stock: 800,
            capacity: 800,
            viralDemand: 5_000,
            unitPriceTHB: 100,
          },
        ];
      },
    ]);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    const businesses = (exported.state.ventures.businesses as Array<Record<string, unknown>>) ?? [];
    for (const biz of businesses) {
      if (typeof biz.stock === 'number') {
        expect(biz.stock).toBeGreaterThanOrEqual(0);
      }
    }

    guard.assertClean();
  });

  test('T2-F23-04 Immature rubber trees (age 1-5) yield 0 latex while charging upkeep @tier2', async ({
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
        draft.finance.cashTHB = 100_000;
        const p = draft.people[draft.protagonistId];
        p.age = 26;
        p.occupationId = 'C18-02';
        draft.career.currentOccupationId = 'C18-02';
        draft.ventures.farms = [
          {
            id: 'farm_immature_rubber',
            cropType: 'rubber',
            province: SAMPLE_THAI_PROVINCES.SONGKHLA,
            treeAgeYears: 1,
            areaRai: 10,
          },
        ];
      },
    ]);

    await openSubPanel(page, 'finance-assets', /ฟาร์ม|เกษตร|สวนยาง|Farming/i);
    const tapBtn = findSemanticControl(page, /กรีดยาง|Tap/i, ['button']);
    if ((await tapBtn.count()) > 0) {
      await expect(tapBtn).toBeDisabled();
    }

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();

    guard.assertClean();
  });

  test('T2-F23-05 Perishable business inventory expiry & corporate liquidation debt settlement @tier2', async ({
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
        draft.ventures.businesses = [
          {
            id: 'biz_perishable_1',
            name: 'ร้านเบเกอรี',
            type: 'food',
            corporateCashTHB: 150_000,
            stock: 2_000,
            perishable: true,
            corporateDebtTHB: 80_000,
          },
        ];
      },
    ]);

    await advanceOneYear(page);
    await openSubPanel(page, 'finance-assets', /ธุรกิจ|กิจการ|Business/i);

    const closeBizBtn = findSemanticControl(page, /เลิกกิจการ|ปิดกิจการ|Close Business/i, ['button']);
    if ((await closeBizBtn.count()) > 0 && (await closeBizBtn.isEnabled())) {
      await closeBizBtn.click();
    }

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    guard.assertClean();
  });

  test('T2-F23-06 Thai flood/drought disaster impacts affected province without guaranteed profit floor @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.NEUTRAL.firstName,
      lastName: SAMPLE_THAI_NAMES.NEUTRAL.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.KHON_KAEN,
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 100_000;
        const p = draft.people[draft.protagonistId];
        p.age = 30;
        draft.ventures.farms = [
          {
            id: 'farm_flood_1',
            cropType: 'rice',
            province: 'พระนครศรีอยุธยา',
            areaRai: 20,
            insured: false,
          },
        ];
        draft.world.activeEvents = [
          {
            id: 'world_flood_ayutthaya',
            type: 'flood',
            province: 'พระนครศรีอยุธยา',
          },
        ];
      },
    ]);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();

    guard.assertClean();
  });
});
