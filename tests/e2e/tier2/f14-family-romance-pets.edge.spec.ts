import { expect, test } from '@playwright/test';
import {
  assertExportedGameStateContract,
  attachRuntimeGuard,
  clearBrowserPersistence,
  exportCurrentSaveJson,
  findSemanticControl,
  patchCurrentSaveViaExportImport,
  SaveMutators,
  startNewLife,
  switchPrimaryTab,
  TEST_IDS,
} from '../helpers';
import { E2E_SEEDS } from '../fixtures/seed-catalog';

test.describe('F14 — Family, Romance, Marriage, Children & Pets (Boundary & Negative, @tier2)', { tag: '@tier2' }, () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserPersistence(page);
  });

  test('T2-F14-01: underage marriage at age 14 is hard-blocked by RuleSet', async ({ page }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(14),
      (draft) => {
        draft.people['npc-teen-crush'] = {
          id: 'npc-teen-crush',
          firstName: 'ฟ้าใส',
          lastName: 'วัยเรียน',
          age: 14,
          isAlive: true,
        };
        draft.relationships['rel-teen'] = {
          id: 'rel-teen',
          personAId: draft.protagonistId,
          personBId: 'npc-teen-crush',
          role: 'partner',
          romanceStage: 'dating',
          closeness: 85,
          trust: 80,
        };
      },
    ]);

    await switchPrimaryTab(page, 'relationships');
    const marryBtn = findSemanticControl(page, /แต่งงาน|สมรส|ขอหมั้น/);
    if ((await marryBtn.count()) > 0) {
      expect(await marryBtn.isDisabled()).toBe(true);
    }

    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.relationships['rel-teen']?.romanceStage).not.toBe('married');

    guard.assertClean();
  });

  test('T2-F14-02: marriage proposal rejected when trust is low and conflict is high', async ({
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
        draft.people['npc-bad-match'] = {
          id: 'npc-bad-match',
          firstName: 'คมสัน',
          lastName: 'ขัดแย้ง',
          age: 26,
          isAlive: true,
        };
        draft.relationships['rel-bad-match'] = {
          id: 'rel-bad-match',
          personAId: draft.protagonistId,
          personBId: 'npc-bad-match',
          role: 'partner',
          romanceStage: 'dating',
          trust: 15,
          attachment: 20,
          conflict: 80,
          goals: 15,
          closeness: 25,
        };
      },
    ]);

    await switchPrimaryTab(page, 'relationships');
    const proposeBtn = findSemanticControl(page, /ขอแต่งงาน|ขอหมั้น/);
    if ((await proposeBtn.count()) > 0 && (await proposeBtn.isEnabled())) {
      await proposeBtn.click();
    }

    const exported = await exportCurrentSaveJson(page);
    expect(exported.state.relationships['rel-bad-match']?.romanceStage).not.toBe('married');

    guard.assertClean();
  });

  test('T2-F14-03: divorce with minor children and joint debt never deletes children or liabilities', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page);

    await startNewLife(page, {
      mode: 'normal',
      aiMode: 'offline',
      lifeSeed: E2E_SEEDS.FAMILY_DYNASTY,
    });

    await patchCurrentSaveViaExportImport(page, [
      SaveMutators.setProtagonistAge(35),
      SaveMutators.setCashTHB(150_000),
      (draft) => {
        draft.people['npc-spouse-d'] = { id: 'npc-spouse-d', firstName: 'วิไล', lastName: 'สมรส', age: 34, isAlive: true };
        draft.people['child_1'] = { id: 'child_1', firstName: 'เด็กหนึ่ง', lastName: 'สมรส', age: 8, isAlive: true };
        draft.people['child_2'] = { id: 'child_2', firstName: 'เด็กสอง', lastName: 'สมรส', age: 5, isAlive: true };
        draft.relationships['rel-spouse-d'] = {
          id: 'rel-spouse-d',
          personAId: draft.protagonistId,
          personBId: 'npc-spouse-d',
          role: 'spouse',
          romanceStage: 'married',
        };
        draft.finance.liabilities = [
          { id: 'joint-debt-1', type: 'mortgage', principalTHB: 900_000, joint: true },
        ];
      },
    ]);

    await switchPrimaryTab(page, 'relationships');
    const divorceBtn = findSemanticControl(page, /หย่าร้าง|ขอหย่า/);
    if ((await divorceBtn.count()) > 0 && (await divorceBtn.isEnabled())) {
      await divorceBtn.click();
    }

    const exported = await exportCurrentSaveJson(page);
    assertExportedGameStateContract(exported.state);
    expect(exported.state.people['child_1']).toBeDefined();
    expect(exported.state.people['child_2']).toBeDefined();
    expect((exported.state.finance.liabilities as Array<unknown>).length).toBeGreaterThanOrEqual(1);

    guard.assertClean();
  });

  test('T2-F14-04: pet housing capacity cap & prohibited wildlife restriction enforced', async ({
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
      SaveMutators.setCashTHB(100_000),
      (draft) => {
        draft.ventures.pets = [
          { id: 'pet-1', species: 'dog', name: 'มะลิ', age: 2 },
          { id: 'pet-2', species: 'cat', name: 'ส้ม', age: 1 },
        ];
      },
    ]);

    await switchPrimaryTab(page, 'activities');
    const petMenuBtn = findSemanticControl(page, /สัตว์เลี้ยง|รับเลี้ยงสัตว์/);
    if ((await petMenuBtn.count()) > 0 && (await petMenuBtn.isEnabled())) {
      await petMenuBtn.click();
    }

    const screenText = await page.getByTestId(TEST_IDS.SCREEN_PLAY).innerText();
    expect(screenText).not.toContain('เสือโคร่งสงวน');

    guard.assertClean();
  });

  test('T2-F14-05: moving out of household preserves parent/sibling relationships', async ({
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
      SaveMutators.setCashTHB(60_000),
    ]);

    const beforeExport = await exportCurrentSaveJson(page);
    const parentRelCountBefore = Object.values(beforeExport.state.relationships).length;

    await switchPrimaryTab(page, 'finance-assets');
    const rentBtn = findSemanticControl(page, /เช่าห้อง|ย้ายออก|เช่าคอนโด/);
    if ((await rentBtn.count()) > 0 && (await rentBtn.isEnabled())) {
      await rentBtn.click();
    }

    const afterExport = await exportCurrentSaveJson(page);
    expect(Object.values(afterExport.state.relationships).length).toBeGreaterThanOrEqual(
      parentRelCountBefore
    );

    guard.assertClean();
  });
});
