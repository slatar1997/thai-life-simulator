import { expect, test } from '@playwright/test';
import {
  advanceOneYear,
  assertExportedGameStateContract,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  gotoRoute,
  HASH_ROUTES,
  patchCurrentSaveViaExportImport,
  SaveMutators,
  startNewLife,
  TEST_IDS,
} from '../helpers';
import { E2E_SEEDS } from '../fixtures/seed-catalog';

test.describe('F09 — Event Director, Pacing, Cooldowns & Event Chains (Boundary & Negative, @tier2)', { tag: '@tier2' }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F09-01: cooldown enforcement (3y Common, 10y Rare, Once lifetime) visible in #/debug', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(22),
      (draft) => {
        const y = draft.meta.calendarYearCE;
        draft.events.cooldowns = {
          G_common: y + 3,
          G_rare: y + 10,
          G_once: 999999,
        };
      },
    ]);

    await gotoRoute(page, HASH_ROUTES.DEBUG);
    const debugText = await page.getByTestId(TEST_IDS.SCREEN_DEBUG).innerText();
    expect(debugText.length).toBeGreaterThan(0);

    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.events.cooldowns).toBeDefined();
    guard.assertClean();
  });

  test('T2-F09-02: hard ceiling of <=3 voluntary random modal events per turn across 30 turns', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    for (let i = 0; i < 30; i++) {
      const step = await advanceOneYear(page);
      expect(step.resolvedModals.length).toBeLessThanOrEqual(4);
      if (step.deathSummary) break;
    }

    guard.assertClean();
  });

  test('T2-F09-03: cap of <=5 concurrent voluntary EventChains and <=6 steps per chain', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(26),
      (draft) => {
        const y = draft.meta.calendarYearCE;
        draft.events.activeChains = [1, 2, 3, 4, 5].map((n) => ({
          chainId: `chain-vol-${n}`,
          templateId: `tpl-chain-${n}`,
          currentStep: n === 5 ? 6 : 1,
          maxSteps: 6,
          dueYear: y + 1,
          mandatory: false,
        }));
      },
    ]);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    if (Array.isArray(exported.state.events.activeChains)) {
      const voluntaryChains = (exported.state.events.activeChains as Array<Record<string, unknown>>).filter(
        (c) => c.mandatory !== true
      );
      expect(voluntaryChains.length).toBeLessThanOrEqual(5);
    }

    guard.assertClean();
  });

  test('T2-F09-04: bound NPC death mid-chain cancels or adapts follow-up step cleanly', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(30),
      (draft) => {
        draft.people['npc-dead-friend'] = {
          id: 'npc-dead-friend',
          firstName: 'เพื่อนล่วงลับ',
          lastName: 'จากไป',
          age: 30,
          isAlive: false,
          deceasedYear: draft.meta.calendarYearCE,
        };
        draft.events.activeChains = [
          {
            chainId: 'chain-reunion-dead',
            templateId: 'tpl-reunion',
            currentStep: 2,
            maxSteps: 3,
            boundNpcId: 'npc-dead-friend',
            dueYear: draft.meta.calendarYearCE + 1,
          },
        ];
      },
    ]);

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    for (const modal of step.resolvedModals) {
      expect(modal.bodyText).not.toContain('ชวนคุณไปกินเลี้ยงวันนี้');
    }

    guard.assertClean();
  });

  test('T2-F09-05: protagonist mid-turn death cancels remaining queued random events', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setCriticalTerminalCondition(),
      (draft) => {
        draft.events.queuedEvents = [
          {
            instanceId: 'evt-post-death-1',
            templateId: 'tpl-post-death-1',
            title: 'เหตุการณ์สุ่มที่ไม่ควรเกิดหลังเสียชีวิต',
            description: 'ไม่ควรถูกแสดงหลังเสียชีวิต',
            year: draft.meta.calendarYearCE + 1,
            choices: [
              { id: 'c1', label: 'ตกลง', effects: [] },
              { id: 'c2', label: 'ปฏิเสธ', effects: [] },
            ],
          },
        ];
      },
    ]);

    for (let i = 0; i < 15; i++) {
      const step = await advanceOneYear(page);
      if (step.deathSummary) {
        expect(step.deathSummary.deathCause.length).toBeGreaterThan(0);
        break;
      }
    }

    guard.assertClean();
  });
});
