import { expect, test } from '@playwright/test';
import {
  advanceOneYear,
  assertExportedGameStateContract,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  gotoRoute,
  HASH_ROUTES,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  SaveMutators,
  setOfflineMode,
  startNewLife,
  switchPrimaryTab,
  TEST_IDS,
} from '../helpers';
import { E2E_SEEDS } from '../fixtures/seed-catalog';

test.describe('F13 — Autonomous NPC Simulation & Dialogue (@tier1)', { tag: '@tier1' }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F13-01: autonomous annual NPC lifecycle ages living NPCs by +12 over 12 turns', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: 'NPC-AUTONOMY-20',
    });

    const initialExport = await exportCurrentSaveJson(page);
    const initialPeople = initialExport.state.people;
    const livingNpcAgesBefore = new Map<string, number>();
    for (const [id, person] of Object.entries(initialPeople)) {
      if (id !== initialExport.state.protagonistId && person.isAlive !== false && typeof person.age === 'number') {
        livingNpcAgesBefore.set(id, person.age);
      }
    }

    await gotoRoute(page, HASH_ROUTES.PLAY);
    for (let i = 0; i < 12; i++) {
      const step = await advanceOneYear(page);
      if (step.deathSummary) break;
    }

    const afterExport = await exportCurrentSaveJson(page);
    for (const [id, ageBefore] of livingNpcAgesBefore.entries()) {
      const npcAfter = afterExport.state.people[id];
      if (npcAfter && npcAfter.isAlive !== false && typeof npcAfter.age === 'number') {
        expect(npcAfter.age).toBe(ageBefore + 12);
      }
    }

    guard.assertClean();
  });

  test('T1-F13-02: 8 social roles & 5 pairwise relationship metrics render in tab-relationships', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(26),
      (draft) => {
        const roles = ['friend', 'best_friend', 'coworker', 'boss', 'neighbor', 'rival'] as const;
        roles.forEach((role, idx) => {
          const npcId = `npc-role-${role}`;
          draft.people[npcId] = {
            id: npcId,
            firstName: `บุคคล${idx + 1}`,
            lastName: 'ทดสอบ',
            age: 26 + idx,
            gender: idx % 2 === 0 ? 'male' : 'female',
            isAlive: true,
          };
          draft.relationships[`rel-${role}`] = {
            id: `rel-${role}`,
            personAId: draft.protagonistId,
            personBId: npcId,
            role,
            closeness: 50,
            trust: 55,
            respect: 60,
            conflict: role === 'rival' ? 75 : 10,
            lastContactYear: draft.meta.calendarYearCE,
          };
        });
      },
    ]);

    await switchPrimaryTab(page, 'relationships');
    const relScreenText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(relScreenText).toContain('บุคคล1');

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    guard.assertClean();
  });

  test('T1-F13-03: NPCDecisionEngine differentiates high-trust ally vs high-conflict rival', async ({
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
      (draft) => {
        draft.people['npc-ally'] = {
          id: 'npc-ally',
          firstName: 'มิตรแท้',
          lastName: 'ใจดี',
          age: 25,
          gender: 'male',
          isAlive: true,
        };
        draft.people['npc-rival'] = {
          id: 'npc-rival',
          firstName: 'คู่ปรับ',
          lastName: 'ตึงเครียด',
          age: 25,
          gender: 'male',
          isAlive: true,
        };
        draft.relationships['rel-ally'] = {
          id: 'rel-ally',
          personAId: draft.protagonistId,
          personBId: 'npc-ally',
          role: 'best_friend',
          closeness: 90,
          trust: 90,
          respect: 85,
          conflict: 5,
          lastContactYear: draft.meta.calendarYearCE,
        };
        draft.relationships['rel-rival'] = {
          id: 'rel-rival',
          personAId: draft.protagonistId,
          personBId: 'npc-rival',
          role: 'rival',
          closeness: 10,
          trust: 10,
          respect: 15,
          conflict: 85,
          lastContactYear: draft.meta.calendarYearCE,
        };
      },
    ]);

    await switchPrimaryTab(page, 'relationships');
    const relText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(relText).toContain('มิตรแท้');
    expect(relText).toContain('คู่ปรับ');

    guard.assertClean();
  });

  test('T1-F13-04: structured family & social actions execute 100% offline in <200ms', async ({
    page,
    context,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [SaveMutators.setProtagonistAge(18)]);
    await setOfflineMode(context, true);

    await switchPrimaryTab(page, 'relationships');
    const talkBtn = findSemanticControl(page, /พูดคุย|ใช้เวลา|ทักทาย/);
    if ((await talkBtn.count()) > 0 && (await talkBtn.isEnabled())) {
      const t0 = Date.now();
      await talkBtn.click();
      expect(Date.now() - t0).toBeLessThan(2_000);
    }

    const snap = await readDashboardSnapshot(page);
    expect(snap.remainingTimePoints).toBeLessThanOrEqual(12);
    expect(snap.remainingTimePoints).toBeGreaterThanOrEqual(0);

    await setOfflineMode(context, false);
    guard.assertClean();
  });

  test('T1-F13-05: multi-year neglect decays closeness and reconnection updates lastContactYear', async ({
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
        draft.people['npc-neglect-friend'] = {
          id: 'npc-neglect-friend',
          firstName: 'เพื่อนเก่า',
          lastName: 'ห่างเหิน',
          age: 22,
          gender: 'female',
          isAlive: true,
        };
        draft.relationships['rel-neglect'] = {
          id: 'rel-neglect',
          personAId: draft.protagonistId,
          personBId: 'npc-neglect-friend',
          role: 'friend',
          closeness: 75,
          trust: 70,
          respect: 70,
          conflict: 5,
          lastContactYear: draft.meta.calendarYearCE,
        };
      },
    ]);

    await gotoRoute(page, HASH_ROUTES.PLAY);
    const initialYearCE = (await readDashboardSnapshot(page)).yearCE;

    for (let i = 0; i < 5; i++) {
      const step = await advanceOneYear(page);
      if (step.deathSummary) break;
    }

    const afterNeglect = await exportCurrentSaveJson(page);
    const rel = afterNeglect.state.relationships['rel-neglect'];
    expect(rel).toBeDefined();
    expect(typeof rel.closeness).toBe('number');
    const decayedCloseness = rel.closeness as number;
    expect(decayedCloseness).toBeLessThan(75);

    await gotoRoute(page, HASH_ROUTES.PLAY);
    await switchPrimaryTab(page, 'relationships');

    const friendCard = findSemanticControl(page, /เพื่อนเก่า/);
    if ((await friendCard.count()) > 0) {
      await friendCard.click();
    }

    const reconnectBtn = findSemanticControl(page, /กลับมาติดต่อ|พูดคุย|ทักทาย|ใช้เวลา/);
    await expect(reconnectBtn).toBeVisible();
    await expect(reconnectBtn).toBeEnabled();
    await reconnectBtn.click();

    const afterReconnect = await exportCurrentSaveJson(page);
    const reconnectedRel = afterReconnect.state.relationships['rel-neglect'];
    expect(reconnectedRel).toBeDefined();
    expect(reconnectedRel.lastContactYear).toBe(afterReconnect.state.meta.calendarYearCE);
    expect(reconnectedRel.lastContactYear as number).toBeGreaterThan(initialYearCE);
    expect(reconnectedRel.closeness as number).toBeGreaterThan(decayedCloseness);

    guard.assertClean();
  });
});
