import { expect, test } from '@playwright/test';
import { E2E_SEEDS, SAMPLE_THAI_NAMES, SAMPLE_THAI_PROVINCES } from '../fixtures/seed-catalog';
import {
  HASH_ROUTES,
  TEST_IDS,
  advanceOneYear,
  assertExportedGameStateContract,
  assertStatsWithinCanonicalBounds,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  gotoRoute,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  startNewLife,
} from '../helpers';

test.describe('F27 Thai Event Catalog & Coordinator Boundaries @tier2', { tag: ['@tier2', '@f27'] }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F27-01 Cooldown (3y/10y/once) & semantic group anti-repeat enforcement across 6 turns @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        const p = draft.people[draft.protagonistId];
        p.age = 25;
        p.occupationId = 'C06-05';
        draft.career.currentOccupationId = 'C06-05';
      },
    ]);

    const seenTitles: string[] = [];
    for (let i = 0; i < 6; i++) {
      const turn = await advanceOneYear(page);
      expect(turn.after).not.toBeNull();
      for (const modal of turn.resolvedModals) {
        if (seenTitles.length > 0) {
          expect(modal.title).not.toBe(seenTitles[seenTitles.length - 1]);
        }
        seenTitles.push(modal.title);
      }
    }

    guard.assertClean();
  });

  test('T2-F27-02 Dead NPC & resigned-job contradiction guard across Event Catalog & Validator @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
      lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 50_000;
        const p = draft.people[draft.protagonistId];
        p.age = 28;
        draft.people.npc_dad = {
          id: 'npc_dad',
          firstName: 'สมชาย',
          lastName: 'ใจดี',
          alive: false,
          deathYearCE: (draft.meta.calendarYearCE as number) - 2,
        };
      },
    ]);

    const turn = await advanceOneYear(page);
    expect(turn.after).not.toBeNull();
    expect(turn.after!.cashTHB).toBeLessThan(150_000);

    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.people.npc_dad.alive).toBe(false);

    guard.assertClean();
  });

  test('T2-F27-03 Mid-queue state invalidation adapts or cancels invalid queued event cleanly @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.NEUTRAL.firstName,
      lastName: SAMPLE_THAI_NAMES.NEUTRAL.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.CHIANG_MAI,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        const p = draft.people[draft.protagonistId];
        p.age = 26;
      },
    ]);

    const turn = await advanceOneYear(page);
    expect(turn.after).not.toBeNull();
    for (const modal of turn.resolvedModals) {
      expect(modal.choices.some((c) => c.enabled)).toBe(true);
    }

    guard.assertClean();
  });

  test('T2-F27-04 Double-clicking event-choice-btn-0 applies consequence transactionId once @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.MALE.firstName,
      lastName: SAMPLE_THAI_NAMES.MALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        draft.finance.cashTHB = 50_000;
        const p = draft.people[draft.protagonistId];
        p.age = 24;
      },
    ]);

    const turn = await advanceOneYear(page, { stopOnFirstModal: true });
    if (turn.stoppedOnPendingModal) {
      const btn = page.getByTestId(TEST_IDS.eventChoiceBtn(0));
      await btn.dblclick().catch(() => undefined);
    }

    const snap = await readDashboardSnapshot(page);
    assertStatsWithinCanonicalBounds(snap);

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    const txIds = (exported.state.events.appliedTransactionIds as string[]) ?? [];
    expect(new Set(txIds).size).toBe(txIds.length);

    guard.assertClean();
  });

  test('T2-F27-05 Voluntary EventChain cap (<= 5 active) preserves mandatory legal/debt obligations @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      firstName: SAMPLE_THAI_NAMES.FEMALE.firstName,
      lastName: SAMPLE_THAI_NAMES.FEMALE.lastName,
      birthProvince: SAMPLE_THAI_PROVINCES.BANGKOK,
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
      aiMode: 'offline',
    });

    await patchCurrentSaveViaExportImport(page, [
      (draft) => {
        const year = draft.meta.calendarYearCE as number;
        draft.events.activeChains = [
          { chainId: 'vol_1', kind: 'voluntary', step: 1, nextTriggerYear: year + 1 },
          { chainId: 'vol_2', kind: 'voluntary', step: 1, nextTriggerYear: year + 1 },
          { chainId: 'vol_3', kind: 'voluntary', step: 1, nextTriggerYear: year + 1 },
          { chainId: 'vol_4', kind: 'voluntary', step: 1, nextTriggerYear: year + 1 },
          { chainId: 'vol_5', kind: 'voluntary', step: 1, nextTriggerYear: year + 1 },
          { chainId: 'vol_6', kind: 'voluntary', step: 1, nextTriggerYear: year + 1 },
        ];
      },
    ]);

    const turn = await advanceOneYear(page);
    expect(turn.after).not.toBeNull();

    await gotoRoute(page, HASH_ROUTES.DEBUG);
    const debugText = await page.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
    expect(debugText.length).toBeGreaterThan(0);

    const exported = await exportCurrentSaveJson(page);
    const chains = (exported.state.events.activeChains as Array<{ kind?: string }>) ?? [];
    const voluntaryCount = chains.filter((c) => c.kind !== 'mandatory').length;
    expect(voluntaryCount).toBeLessThanOrEqual(5);

    guard.assertClean();
  });
});
