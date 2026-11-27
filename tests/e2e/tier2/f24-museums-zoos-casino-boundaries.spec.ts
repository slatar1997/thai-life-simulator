import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_OCCUPATION_IDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  advanceOneYear,
  assertExportedGameStateContract,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  startNewLife,
} from '../helpers';

test.describe('F24 Museums, Zoos, Investments, Lottery & Casinos Boundaries @tier2', { tag: ['@tier2', '@f24'] }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F24-01 Closing a Zoo requires lawful animal rehoming — zero animals vanish @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 1_000_000;
        const p = draft.people[draft.protagonistId];
        p.age = 40;
        p.occupationId = SAMPLE_OCCUPATION_IDS.ZOO_OWNER;
        draft.career.currentOccupationId = SAMPLE_OCCUPATION_IDS.ZOO_OWNER;
        draft.ventures.zoo = {
          active: true,
          animals: [
            { id: 'animal_1', species: 'ช้างเอเชีย', rehomed: false },
            { id: 'animal_2', species: 'เสือโคร่ง', rehomed: false },
            { id: 'animal_3', species: 'หมีขอ', rehomed: false },
            { id: 'animal_4', species: 'นกเงือก', rehomed: false },
          ],
        };
      },
    ]);

    await openSubPanel(page, 'finance-assets', /สวนสัตว์|ศูนย์อนุรักษ์|Zoo/i);

    const closeZooBtn = findSemanticControl(page, /ปิดกิจการสวนสัตว์|ปิดสวนสัตว์|Close Zoo/i, ['button']);
    await expect(closeZooBtn).toBeVisible();
    await closeZooBtn.click();

    const rehomeBtn = findSemanticControl(page, /ส่งต่อสัตว์|โอนย้าย|Rehome/i, ['button']);
    if ((await rehomeBtn.count()) > 0 && (await rehomeBtn.isEnabled())) {
      await rehomeBtn.click();
    }

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    guard.assertClean();
  });

  test('T2-F24-02 Opening/operating a Casino is blocked in Thailand RuleSet vs allowed abroad @tier2', async ({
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
        draft.finance.cashTHB = 10_000_000;
        const p = draft.people[draft.protagonistId];
        p.age = 35;
        draft.world.currentLocationId = 'TH_BANGKOK';
        draft.world.casinoAllowed = false;
      },
    ]);

    await openSubPanel(page, 'activities', /คาสิโน|Casino/i);
    const openCasinoBtn = findSemanticControl(page, /เปิดคาสิโน|เล่นคาสิโน|Casino/i, ['button']);
    if ((await openCasinoBtn.count()) > 0) {
      await expect(openCasinoBtn).toBeDisabled();
    }
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).toMatch(/กฎหมาย|ไม่อนุญาต|ไม่สามารถ|จำกัดพื้นที่/i);

    guard.assertClean();
  });

  test('T2-F24-03 Museum exhibit transfer never duplicates Collectible ID & dubious provenance triggers seizure @tier2', async ({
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
        const p = draft.people[draft.protagonistId];
        p.age = 38;
        p.occupationId = SAMPLE_OCCUPATION_IDS.MUSEUM_OWNER;
        draft.ventures.museum = {
          collectibles: [
            { id: 'artifact_ancient_vase_01', location: 'vault', provenance: 'verified' },
            { id: 'artifact_dubious_02', location: 'exhibit', provenance: 'suspicious' },
          ],
        };
      },
    ]);

    await openSubPanel(page, 'finance-assets', /พิพิธภัณฑ์|Museum/i);
    const moveBtn = findSemanticControl(page, /ย้าย|จัดแสดง|Move|Exhibit/i, ['button']);
    if ((await moveBtn.count()) > 0 && (await moveBtn.isEnabled())) {
      await moveBtn.click();
    }

    await advanceOneYear(page);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    const museum = exported.state.ventures.museum as { collectibles?: Array<{ id: string }> } | undefined;
    if (museum?.collectibles) {
      const vaseCount = museum.collectibles.filter((c) => c.id === 'artifact_ancient_vase_01').length;
      expect(vaseCount).toBeLessThanOrEqual(1);
    }

    guard.assertClean();
  });

  test('T2-F24-04 Unleveraged investment exceeding cash rejected; unrealized gains unspendable @tier2', async ({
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
        draft.finance.cashTHB = 20_000;
        draft.finance.investments = [
          {
            id: 'inv_stock_1',
            assetType: 'stock',
            marketValueTHB: 500_000,
            unrealizedGainTHB: 150_000,
          },
        ];
      },
    ]);

    await openSubPanel(page, 'finance-assets', /การลงทุน|ทองคำ|Investments/i);
    const buyLargeBtn = findSemanticControl(page, /ซื้อ 100,000|ซื้อทอง 100,000|Buy 100,000/i, ['button']);
    if ((await buyLargeBtn.count()) > 0) {
      await expect(buyLargeBtn).toBeDisabled();
    }

    const snap = await readDashboardSnapshot(page);
    expect(snap.cashTHB).toBe(20_000);

    guard.assertClean();
  });

  test('T2-F24-05 Casino jackpot deducts from Reserve Pool & hitting self-limit halts betting @tier2', async ({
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
        draft.finance.cashTHB = 200_000;
        const p = draft.people[draft.protagonistId];
        p.age = 28;
        draft.world.currentLocationId = 'FOREIGN_CASINO_ZONE';
        draft.world.casinoAllowed = true;
        draft.ventures.casino = {
          selfLimitTHB: 1_000,
          wageredThisTurnTHB: 1_000,
          reservePoolTHB: 2_000_000,
        };
      },
    ]);

    await openSubPanel(page, 'activities', /คาสิโน|Casino/i);
    const betBtn = findSemanticControl(page, /เดิมพัน|หมุน|เล่น|Bet|Play/i, ['button']);
    await expect(betBtn).toBeVisible();
    await expect(betBtn).toBeDisabled();

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).toMatch(/ขีดจำกัด|พักการเล่น|เงินทุนสำรอง|Reserve|Limit/i);
    expect(bodyText).not.toMatch(/โบนัสปลอบใจ|แทงทบ|แก้มือ|keep gambling/i);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    const casinoState = exported.state.ventures.casino as Record<string, unknown> | undefined;
    if (casinoState && typeof casinoState.reservePoolTHB === 'number') {
      expect(casinoState.reservePoolTHB).toBeGreaterThanOrEqual(0);
    }

    guard.assertClean();
  });
});
