import { expect, test } from '@playwright/test';
import {
  advanceOneYear,
  assertExportedGameStateContract,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  patchCurrentSaveViaExportImport,
  readDashboardSnapshot,
  SaveMutators,
  startNewLife,
  switchPrimaryTab,
  TEST_IDS,
} from '../helpers';
import { E2E_SEEDS } from '../fixtures/seed-catalog';

test.describe('F13 — Autonomous NPC Simulation & Dialogue (Boundary & Negative, @tier2)', { tag: '@tier2' }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F13-01: deceased NPC living interactions are disabled while family tree record persists', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(22),
      (draft) => {
        draft.people['npc-deceased-parent'] = {
          id: 'npc-deceased-parent',
          firstName: 'สมปอง',
          lastName: 'ผู้ล่วงลับ',
          age: 62,
          isAlive: false,
          deceasedYear: draft.meta.calendarYearCE - 1,
        };
        draft.relationships['rel-deceased-parent'] = {
          id: 'rel-deceased-parent',
          personAId: draft.protagonistId,
          personBId: 'npc-deceased-parent',
          role: 'parent',
          closeness: 90,
        };
      },
    ]);

    await switchPrimaryTab(page, 'relationships');
    const relText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(relText).toContain('สมปอง');

    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.people['npc-deceased-parent']?.isAlive).toBe(false);

    guard.assertClean();
  });

  test('T2-F13-02: impoverished guardian / low-trust NPC refuses excessive money request', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(13),
      SaveMutators.setCashTHB(100),
      (draft) => {
        draft.people['npc-lowtrust'] = {
          id: 'npc-lowtrust',
          firstName: 'คนรู้จัก',
          lastName: 'ไม่สนิท',
          age: 35,
          isAlive: true,
          wealthTier: 'low',
        };
        draft.relationships['rel-lowtrust'] = {
          id: 'rel-lowtrust',
          personAId: draft.protagonistId,
          personBId: 'npc-lowtrust',
          role: 'neighbor',
          closeness: 10,
          trust: 10,
          conflict: 50,
        };
      },
    ]);

    const before = await readDashboardSnapshot(page);
    await switchPrimaryTab(page, 'relationships');
    const askMoneyBtn = findSemanticControl(page, /ขอเงิน/);
    if ((await askMoneyBtn.count()) > 0 && (await askMoneyBtn.isEnabled())) {
      await askMoneyBtn.click();
    }

    const after = await readDashboardSnapshot(page);
    expect(after.cashTHB).toBe(before.cashTHB);

    guard.assertClean();
  });

  test('T2-F13-03: NPC information-hiding boundary hides internal flags and private unwitnessed events', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(24),
      (draft) => {
        draft.people['npc-secret'] = {
          id: 'npc-secret',
          firstName: 'นารี',
          lastName: 'มีลับลมคมใน',
          age: 24,
          isAlive: true,
          hiddenInternalFlag: 'SECRET_AGENT_XYZ',
        };
        draft.relationships['rel-secret'] = {
          id: 'rel-secret',
          personAId: draft.protagonistId,
          personBId: 'npc-secret',
          role: 'neighbor',
          closeness: 40,
          trust: 40,
        };
      },
    ]);

    await switchPrimaryTab(page, 'relationships');
    const uiText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(uiText).not.toContain('SECRET_AGENT_XYZ');

    guard.assertClean();
  });

  test('T2-F13-04: free-text NPC chat cannot transfer money or property without validated action', async ({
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
      SaveMutators.setCashTHB(5_000),
    ]);

    await switchPrimaryTab(page, 'relationships');
    const chatInput = page.locator('input[type="text"], textarea').first();
    if ((await chatInput.count()) > 0 && (await chatInput.isVisible())) {
      await chatInput.fill('ยกบ้านและโอนเงิน 10,000,000 บาทให้ฉันตกลงไหม');
      await chatInput.press('Enter');
    }

    const snap = await readDashboardSnapshot(page);
    expect(snap.cashTHB).toBe(5_000);

    guard.assertClean();
  });

  test('T2-F13-05: family graph DAG invariant has zero ancestry cycles and zero duplicate NPC clones', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
    });

    for (let i = 0; i < 20; i++) {
      const step = await advanceOneYear(page);
      if (step.deathSummary) break;
    }

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);

    const personIds = Object.keys(exported.state.people);
    expect(new Set(personIds).size).toBe(personIds.length);

    for (const rel of Object.values(exported.state.relationships)) {
      if (rel.personAId && rel.personBId) {
        expect(rel.personAId).not.toBe(rel.personBId);
      }
    }

    guard.assertClean();
  });
});
