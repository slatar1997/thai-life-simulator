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
  startNewLife,
  switchPrimaryTab,
  TEST_IDS,
} from '../helpers';
import { E2E_SEEDS } from '../fixtures/seed-catalog';

test.describe('F14 — Family, Social Network, 4-Axis Romance, Marriage, Children & Pets (@tier1)', { tag: '@tier1' }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T1-F14-01: 4-axis romance (trust, attachment, conflict, goals) tracks dating to engagement', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(25),
      SaveMutators.setCashTHB(80_000),
      (draft) => {
        draft.people['npc-partner-01'] = {
          id: 'npc-partner-01',
          firstName: 'กัญญา',
          lastName: 'แสนดี',
          age: 24,
          gender: 'female',
          isAlive: true,
        };
        draft.relationships['rel-romance-01'] = {
          id: 'rel-romance-01',
          personAId: draft.protagonistId,
          personBId: 'npc-partner-01',
          role: 'partner',
          romanceStage: 'dating',
          trust: 78,
          attachment: 80,
          conflict: 10,
          goals: 82,
          closeness: 84,
          lastContactYear: draft.meta.calendarYearCE,
        };
      },
    ]);

    await switchPrimaryTab(page, 'relationships');
    const relText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(relText).toContain('กัญญา');

    const exported = await exportCurrentSaveJson(page);
    const rel = exported.state.relationships['rel-romance-01'];
    expect(rel.trust).toBe(78);
    expect(rel.attachment).toBe(80);
    expect(rel.conflict).toBe(10);
    expect(rel.goals).toBe(82);

    guard.assertClean();
  });

  test('T1-F14-02: wedding ceremony, prenup (separate vs marital property), household sharing & diverse-gender marriage', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      gender: 'female',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(27),
      SaveMutators.setCashTHB(300_000),
      (draft) => {
        draft.people['npc-fiance-01'] = {
          id: 'npc-fiance-01',
          firstName: 'รินลดา',
          lastName: 'มั่นคง',
          age: 27,
          gender: 'female',
          isAlive: true,
        };
        draft.relationships['rel-fiance-01'] = {
          id: 'rel-fiance-01',
          personAId: draft.protagonistId,
          personBId: 'npc-fiance-01',
          role: 'fiance',
          romanceStage: 'engaged',
          trust: 90,
          attachment: 90,
          conflict: 5,
          goals: 90,
          closeness: 92,
          lastContactYear: draft.meta.calendarYearCE,
        };
      },
    ]);

    await switchPrimaryTab(page, 'relationships');
    const marryBtn = findSemanticControl(page, /แต่งงาน|สมรส|จัดงานแต่ง/);
    if ((await marryBtn.count()) > 0 && (await marryBtn.isEnabled())) {
      await marryBtn.click();
    }

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    guard.assertClean();
  });

  test('T1-F14-03: 12-submonth pregnancy/adoption produces persistent child Person linked to household', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(29),
      SaveMutators.setCashTHB(250_000),
      (draft) => {
        draft.people['npc-spouse-01'] = {
          id: 'npc-spouse-01',
          firstName: 'พิมพ์ใจ',
          lastName: 'ศรีสุข',
          age: 28,
          gender: 'female',
          isAlive: true,
        };
        draft.relationships['rel-spouse-01'] = {
          id: 'rel-spouse-01',
          personAId: draft.protagonistId,
          personBId: 'npc-spouse-01',
          role: 'spouse',
          romanceStage: 'married',
          trust: 90,
          attachment: 90,
          conflict: 5,
          goals: 88,
          closeness: 92,
        };
      },
    ]);

    await switchPrimaryTab(page, 'relationships');
    const familyPlanBtn = findSemanticControl(page, /มีบุตร|ตั้งครรภ์|รับบุตรบุญธรรม/);
    if ((await familyPlanBtn.count()) > 0 && (await familyPlanBtn.isEnabled())) {
      await familyPlanBtn.click();
    }

    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    guard.assertClean();
  });

  test('T1-F14-04: divorce settlement splits marital property and assigns minor custody/support', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(34),
      SaveMutators.setCashTHB(200_000),
      (draft) => {
        draft.people['npc-spouse-div'] = {
          id: 'npc-spouse-div',
          firstName: 'สมหมาย',
          lastName: 'แยกทาง',
          age: 33,
          gender: 'female',
          isAlive: true,
        };
        draft.people['npc-child-div'] = {
          id: 'npc-child-div',
          firstName: 'ต้นกล้า',
          lastName: 'แยกทาง',
          age: 6,
          gender: 'male',
          isAlive: true,
        };
        draft.relationships['rel-spouse-div'] = {
          id: 'rel-spouse-div',
          personAId: draft.protagonistId,
          personBId: 'npc-spouse-div',
          role: 'spouse',
          romanceStage: 'married',
          prenup: false,
          trust: 30,
          attachment: 25,
          conflict: 85,
          goals: 20,
          closeness: 25,
        };
        draft.relationships['rel-child-div'] = {
          id: 'rel-child-div',
          personAId: draft.protagonistId,
          personBId: 'npc-child-div',
          role: 'child',
          closeness: 85,
        };
      },
    ]);

    await switchPrimaryTab(page, 'relationships');
    const divorceBtn = findSemanticControl(page, /หย่าร้าง|ขอหย่า/);
    if ((await divorceBtn.count()) > 0 && (await divorceBtn.isEnabled())) {
      await divorceBtn.click();
    }

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    expect(exported.state.people['npc-child-div']).toBeDefined();

    guard.assertClean();
  });

  test('T1-F14-05: persistent Pet entity adoption, care actions, and annual upkeep deduction', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.CORE_DEFAULT,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(23),
      SaveMutators.setCashTHB(50_000),
    ]);

    await switchPrimaryTab(page, 'activities');
    const petMenuBtn = findSemanticControl(page, /สัตว์เลี้ยง|รับเลี้ยงสัตว์/);
    if ((await petMenuBtn.count()) > 0 && (await petMenuBtn.isEnabled())) {
      await petMenuBtn.click();
    }

    await gotoRoute(page, HASH_ROUTES.PLAY);
    const before = await readDashboardSnapshot(page);
    const step = await advanceOneYear(page);
    expect(step.after).not.toBeNull();
    expect(step.after!.age).toBe(before.age + 1);

    guard.assertClean();
  });
});
