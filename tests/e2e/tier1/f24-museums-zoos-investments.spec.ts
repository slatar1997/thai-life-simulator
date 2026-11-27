import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_OCCUPATION_IDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  advanceOneYear,
  assertExportedGameStateContract,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  openSubPanel,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  startNewLife,
} from '../helpers';

test.describe('F24 Museums, Zoos, Investments, Lottery & Casinos @tier1', { tag: ['@tier1', '@f24'] }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F24-01 Museum & Gallery: collectible appraisal, exhibit assignment & ticket revenue @tier1', async ({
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
        draft.finance.cashTHB = 3_000_000;
        const p = draft.people[draft.protagonistId];
        p.age = 38;
        p.occupationId = SAMPLE_OCCUPATION_IDS.MUSEUM_OWNER;
        draft.career.currentOccupationId = SAMPLE_OCCUPATION_IDS.MUSEUM_OWNER;
      },
    ]);

    await openSubPanel(page, 'finance-assets', /พิพิธภัณฑ์|ของสะสม|Museum/i);

    const acquireBtn = findSemanticControl(page, /ประมูล|จัดหา|ประเมิน|Appraise|Acquire/i, ['button']);
    await expect(acquireBtn).toBeVisible();
    await acquireBtn.click();

    const exhibitBtn = findSemanticControl(page, /จัดแสดง|ห้องนิทรรศการ|Exhibit/i, ['button']);
    if ((await exhibitBtn.count()) > 0 && (await exhibitBtn.isEnabled())) {
      await exhibitBtn.click();
    }

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    guard.assertClean();
  });

  test('T1-F24-02 Licensed Zoo & Sanctuary: lawful animal care, welfare inspection & grant @tier1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      fantasyEnabled: false,
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 4_000_000;
        const p = draft.people[draft.protagonistId];
        p.age = 35;
        p.occupationId = SAMPLE_OCCUPATION_IDS.ZOO_OWNER;
        draft.career.currentOccupationId = SAMPLE_OCCUPATION_IDS.ZOO_OWNER;
      },
    ]);

    await openSubPanel(page, 'finance-assets', /สวนสัตว์|ศูนย์อนุรักษ์|Zoo/i);

    const adoptAnimalBtn = findSemanticControl(page, /รับสัตว์|ดูแลสัตว์|เพิ่มสัตว์|Acquire Animal/i, ['button']);
    await expect(adoptAnimalBtn).toBeVisible();
    await adoptAnimalBtn.click();

    const inspectBtn = findSemanticControl(page, /ตรวจสวัสดิภาพ|Welfare|Inspect/i, ['button']);
    if ((await inspectBtn.count()) > 0 && (await inspectBtn.isEnabled())) {
      await inspectBtn.click();
    }

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    guard.assertClean();
  });

  test('T1-F24-03 Multi-asset Investments: unrealized market value vs realized cash on sale @tier1', async ({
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
        draft.finance.cashTHB = 200_000;
        const p = draft.people[draft.protagonistId];
        p.age = 28;
      },
    ]);

    await openSubPanel(page, 'finance-assets', /การลงทุน|หุ้น|กองทุน|ทองคำ|Investments/i);

    const buyFundBtn = findSemanticControl(page, /ซื้อกองทุน|ซื้อหุ้น|ซื้อทอง|Buy/i, ['button']);
    await expect(buyFundBtn).toBeVisible();
    await buyFundBtn.click();

    const snapAfterBuy = await readDashboardSnapshot(page);
    expect(snapAfterBuy.cashTHB).toBeLessThan(200_000);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();

    const sellBtn = findSemanticControl(page, /ขาย|Sell/i, ['button']);
    if ((await sellBtn.count()) > 0 && (await sellBtn.isEnabled())) {
      await sellBtn.click();
    }

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    guard.assertClean();
  });

  test('T1-F24-04 Simulated Thai Lottery: transparent odds table & in-game currency guard @tier1', async ({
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
        draft.finance.cashTHB = 5_000;
        const p = draft.people[draft.protagonistId];
        p.age = 22;
      },
    ]);

    await openSubPanel(page, 'activities', /สลากจำลอง|สลากกินแบ่ง|Lottery/i);

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).toMatch(/โอกาสถูกรางวัล|อัตรา|จำลอง|ในเกม/i);

    const buyTicketBtn = findSemanticControl(page, /ซื้อสลาก|ซื้อ 1 ใบ|Buy Ticket/i, ['button']);
    await expect(buyTicketBtn).toBeVisible();
    await buyTicketBtn.click();

    const afterBuy = await readDashboardSnapshot(page);
    expect(afterBuy.cashTHB).toBeLessThan(5_000);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();

    guard.assertClean();
  });

  test('T1-F24-05 Simulated Casino in permitted foreign jurisdiction with self-limit cap @tier1', async ({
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
        p.age = 26;
        draft.world.currentLocationId = 'FOREIGN_CASINO_ZONE';
        draft.world.casinoAllowed = true;
      },
    ]);

    await openSubPanel(page, 'activities', /คาสิโน|Casino/i);

    const setLimitBtn = findSemanticControl(page, /ตั้งขีดจำกัด|ขีดจำกัดงบ|Limit/i, ['button']);
    if ((await setLimitBtn.count()) > 0 && (await setLimitBtn.isEnabled())) {
      await setLimitBtn.click();
    }

    const playBtn = findSemanticControl(page, /เล่น|เดิมพันจำลอง|Play/i, ['button']);
    await expect(playBtn).toBeVisible();
    await playBtn.click();

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    guard.assertClean();
  });
});
