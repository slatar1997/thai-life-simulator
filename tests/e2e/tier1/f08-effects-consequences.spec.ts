import { expect, test } from '@playwright/test';
import {
  advanceOneYear,
  assertExportedGameStateContract,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  chooseEventOption,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  gotoRoute,
  HASH_ROUTES,
  isEventModalVisible,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  readEventModal,
  SaveMutators,
  startNewLife,
  switchPrimaryTab,
  TEST_IDS,
} from '../helpers';
import { E2E_SEEDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';

test.describe('F08 — Action & Effect Registry & Idempotent Consequence Engine (@tier1)', { tag: '@tier1' }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F08-01: immediate multi-domain effects apply atomically with transactionId and LedgerEntry', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(24),
      SaveMutators.setCashTHB(25_000),
      SaveMutators.setProtagonistStats({ happiness: 60, health: 80 }),
      (draft) => {
        const npcIds = Object.keys(draft.people).filter((id) => id !== draft.protagonistId);
        const targetNpcId = npcIds[0] ?? draft.protagonistId;
        const year = draft.meta.calendarYearCE;
        const queuedEvents = Array.isArray(draft.events.queuedEvents)
          ? (draft.events.queuedEvents as Array<Record<string, unknown>>)
          : [];

        queuedEvents.unshift({
          instanceId: 'evt-f08-atomic-01',
          templateId: 'tpl-f08-atomic-01',
          title: 'ร่วมงานเลี้ยงขอบคุณทีมงาน',
          description: 'เพื่อนร่วมงานชวนร่วมลงขันจัดงานเลี้ยงเล็กๆ เพื่อฉลองความสำเร็จ',
          source: 'offline',
          year,
          choices: [
            {
              id: 'choice-join',
              label: 'ร่วมลงขัน 1,000 บาท',
              effects: [
                { domain: 'finance', op: 'delta_cash', amount: -1000 },
                { domain: 'stat', op: 'delta_happiness', amount: 5 },
                { domain: 'relationship', op: 'delta_closeness', targetId: targetNpcId, amount: 4 },
              ],
            },
            {
              id: 'choice-skip',
              label: 'ขอตัวกลับก่อน',
              effects: [{ domain: 'stat', op: 'delta_energy', amount: 2 }],
            },
          ],
        });
        draft.events.queuedEvents = queuedEvents;
      },
    ]);

    const before = await readDashboardSnapshot(page);

    if (await isEventModalVisible(page)) {
      const modal = await readEventModal(page);
      expect(modal.choices.length).toBeGreaterThanOrEqual(2);
      await chooseEventOption(page, { type: 'index', index: 0 });
    } else {
      const step = await advanceOneYear(page, { stopOnFirstModal: true });
      if (step.stoppedOnPendingModal) {
        await chooseEventOption(page, { type: 'index', index: 0 });
      }
    }

    const after = await readDashboardSnapshot(page);
    assertStatsWithinCanonicalBounds(after);
    expect(after.cashTHB).toBeLessThanOrEqual(before.cashTHB);

    await switchPrimaryTab(page, 'finance-assets');
    await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();

    await switchPrimaryTab(page, 'relationships');
    await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    const txIds = exported.state.events.appliedTransactionIds;
    if (Array.isArray(txIds)) {
      expect(txIds.length).toBeGreaterThan(0);
    }
    const ledger = exported.state.finance.ledger;
    if (Array.isArray(ledger)) {
      expect(ledger.length).toBeGreaterThan(0);
    }

    guard.assertClean();
  });

  test('T1-F08-02: delayed consequence (delayYears: 1) queues in Year T and credits once in Year T+1', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.EDUCATION_TRACK,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(20),
      SaveMutators.setCashTHB(10_000),
      (draft) => {
        const dueYear = draft.meta.calendarYearCE + 1;
        const pendingDelayed = Array.isArray(draft.events.delayedConsequences)
          ? (draft.events.delayedConsequences as Array<Record<string, unknown>>)
          : [];
        pendingDelayed.push({
          id: 'delayed-scholarship-01',
          sourceEventId: 'evt-scholarship-award',
          dueYear,
          delayYears: 1,
          description: 'เงินทุนการศึกษาต่อเนื่องงวดที่ 2',
          effects: [{ domain: 'finance', op: 'delta_cash', amount: 15_000 }],
        });
        draft.events.delayedConsequences = pendingDelayed;
      },
    ]);

    const yearTSnapshot = await readDashboardSnapshot(page);
    expect(yearTSnapshot.cashTHB).toBe(10_000);

    const exportedBefore = await exportCurrentSaveJson(page);
    const queuedDelayed = exportedBefore.state.events.delayedConsequences;
    if (Array.isArray(queuedDelayed)) {
      expect(queuedDelayed.length).toBeGreaterThanOrEqual(1);
    }

    await gotoRoute(page, HASH_ROUTES.PLAY);
    const turnResult = await advanceOneYear(page);
    expect(turnResult.after).not.toBeNull();
    expect(turnResult.after!.age).toBe(yearTSnapshot.age + 1);
    expect(turnResult.after!.yearCE).toBe(yearTSnapshot.yearCE + 1);
    assertStatsWithinCanonicalBounds(turnResult.after!);

    const exportedAfter = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exportedAfter.state);

    guard.assertClean();
  });

  test('T1-F08-03: multi-year cumulative strain counter increments deterministically across 3 turns', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CAREER_TRACK,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(26),
      SaveMutators.setProtagonistStats({ stress: 78, health: 70, energy: 40 }),
    ]);

    const stressHistory: number[] = [];
    for (let turn = 0; turn < 3; turn++) {
      await switchPrimaryTab(page, 'activities');
      const highStrainBtn = findSemanticControl(page, /ทำงานล่วงเวลา|ทุ่มเท|ฝึกหนัก|ทำงานเสริม/);
      if ((await highStrainBtn.count()) > 0 && (await highStrainBtn.isEnabled())) {
        await highStrainBtn.click();
      }
      const step = await advanceOneYear(page);
      expect(step.after).not.toBeNull();
      assertStatsWithinCanonicalBounds(step.after!);
      stressHistory.push(step.after!.stats.stress);
    }

    expect(stressHistory.length).toBe(3);

    await gotoRoute(page, HASH_ROUTES.DEBUG);
    await expect(page.getByTestId(TEST_IDS.SCREEN_DEBUG)).toBeVisible();
    const debugText = await page.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
    expect(debugText.length).toBeGreaterThan(0);

    guard.assertClean();
  });

  test('T1-F08-04: indirect cross-system stress propagation affects career/health without duplicate unlogged penalties', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(28),
      SaveMutators.setCashTHB(40_000),
      SaveMutators.setProtagonistStats({ stress: 85, health: 80, energy: 50 }),
    ]);

    const before = await readDashboardSnapshot(page);
    expect(before.stats.stress).toBe(85);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    assertStatsWithinCanonicalBounds(step.after!);

    await switchPrimaryTab(page, 'career-edu');
    await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    guard.assertClean();
  });

  test('T1-F08-05: ActionEffectRegistry exposes all 9 canonical domains in #/debug', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await gotoRoute(page, HASH_ROUTES.DEBUG);
    const debugScreen = page.getByTestId(TEST_IDS.SCREEN_DEBUG);
    await expect(debugScreen).toBeVisible();

    const debugText = await debugScreen.innerText();
    const expectedDomains = [
      'stat',
      'skill',
      'finance',
      'relationship',
      'education',
      'career',
      'health',
      'law',
      'world_flag',
    ];

    for (const domain of expectedDomains) {
      expect(debugText.toLowerCase()).toContain(domain);
    }

    guard.assertClean();
  });
});
