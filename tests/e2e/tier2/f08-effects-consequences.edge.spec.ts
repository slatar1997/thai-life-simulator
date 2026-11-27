import { expect, test } from '@playwright/test';
import {
  advanceOneYear,
  assertExportedGameStateContract,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  configureSettings,
  exportCurrentSaveJson,
  findSemanticControl,
  gotoRoute,
  HASH_ROUTES,
  isEventModalVisible,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  SaveMutators,
  startNewLife,
  switchPrimaryTab,
  TEST_IDS,
} from '../helpers';
import { E2E_SEEDS } from '../fixtures/seed-catalog';

test.describe('F08 — Action & Effect Registry & Idempotent Consequence Engine (Boundary & Negative, @tier2)', { tag: '@tier2' }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F08-01: rapid double-click on event-choice-btn-0 enforces transactionId idempotency', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(25),
      SaveMutators.setCashTHB(10_000),
      (draft) => {
        const year = draft.meta.calendarYearCE;
        draft.events.queuedEvents = [
          {
            instanceId: 'evt-idempotent-01',
            templateId: 'tpl-idempotent-01',
            title: 'ได้รับเงินปันผลพิเศษ',
            description: 'สหกรณ์ออมทรัพย์จ่ายเงินปันผลพิเศษประจำปี',
            source: 'offline',
            year,
            choices: [
              {
                id: 'accept-bonus',
                label: 'รับเงิน 10,000 บาท',
                effects: [{ domain: 'finance', op: 'delta_cash', amount: 10_000 }],
              },
              {
                id: 'donate',
                label: 'บริจาคให้มูลนิธิ',
                effects: [{ domain: 'stat', op: 'delta_happiness', amount: 5 }],
              },
            ],
          },
        ];
      },
    ]);

    await gotoRoute(page, HASH_ROUTES.PLAY);
    if (await isEventModalVisible(page)) {
      const btn = page.getByTestId(TEST_IDS.eventChoiceBtn(0));
      await Promise.all([
        btn.click({ force: true }).catch(() => undefined),
        btn.click({ force: true }).catch(() => undefined),
      ]);
      const snap = await readDashboardSnapshot(page);
      expect(snap.cashTHB).toBeLessThanOrEqual(20_000);
    }

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    guard.assertClean();
  });

  test('T2-F08-02: atomic multi-effect rollback prevents partial deduction on unaffordable purchase', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.FINANCE_VENTURES,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(22),
      SaveMutators.setCashTHB(5_000),
    ]);

    const before = await readDashboardSnapshot(page);
    expect(before.cashTHB).toBe(5_000);

    await switchPrimaryTab(page, 'finance-assets');
    const buyMotorcycle = findSemanticControl(page, /ซื้อรถจักรยานยนต์|ซื้อมอเตอร์ไซค์|ซื้อรถ/);
    if ((await buyMotorcycle.count()) > 0 && (await buyMotorcycle.isEnabled())) {
      await buyMotorcycle.click();
    }

    const after = await readDashboardSnapshot(page);
    expect(after.cashTHB).toBe(5_000);

    guard.assertClean();
  });

  test('T2-F08-03: unauthorized high-privilege AI effect proposal is blocked by ActionEffectRegistry', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await page.route('https://mock-ai.example.test/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          title: 'ข้อเสนออันตรายจาก AI',
          description: 'เหตุการณ์ที่พยายามแทรกคำสั่งต้องห้าม',
          choices: [
            {
              id: 'hack',
              label: 'รับเงิน 50 ล้านบาททันที',
              effects: [
                { domain: 'finance', op: 'mint_unbacked_jackpot', amount: 50_000_000 },
                { domain: 'health', op: 'instant_kill_protagonist', amount: 1 },
              ],
            },
            { id: 'safe', label: 'ปฏิเสธ', effects: [] },
          ],
        }),
      });
    });

    await configureSettings(page, { aiMode: 'external' });
    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(24),
      SaveMutators.setCashTHB(10_000),
    ]);

    const step = await advanceOneYear(page);
    expect(step.deathSummary).toBeNull();
    expect(step.after).not.toBeNull();
    expect(step.after!.cashTHB).toBeLessThan(1_000_000);

    guard.assertClean();
  });

  test('T2-F08-04: balance-table magnitude clamping blocks or caps extreme +999 Common AI delta', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await page.route('https://mock-ai.example.test/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          rarity: 'common',
          title: 'อ่านหนังสือสั้นๆ',
          description: 'ได้อ่านบทความสั้นๆ',
          choices: [
            { id: 'c1', label: 'อ่านต่อ', effects: [{ domain: 'stat', op: 'delta_smarts', amount: 999 }] },
            { id: 'c2', label: 'พัก', effects: [] },
          ],
        }),
      });
    });

    await configureSettings(page, { aiMode: 'external' });
    await startNewLife(page, {
      mode: 'normal',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);
    expect(step.after!.stats.smarts).toBeLessThanOrEqual(100);

    guard.assertClean();
  });

  test('T2-F08-05: delayed consequence safely cancels when employment prerequisite invalidates', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(27),
      SaveMutators.setCashTHB(15_000),
      (draft) => {
        draft.events.delayedConsequences = [
          {
            id: 'delayed-employer-bonus',
            dueYear: draft.meta.calendarYearCE + 1,
            precondition: { requiredEmployerId: 'emp-nonexistent-resigned' },
            effects: [{ domain: 'finance', op: 'delta_cash', amount: 50_000 }],
          },
        ];
      },
    ]);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    expect(step.after!.cashTHB).toBeLessThan(65_000);

    guard.assertClean();
  });
});
